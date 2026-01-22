from httpx import request
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from rest_framework.decorators import api_view
import random
from .models import User, Transaction, Wallet, MoneyRequest, Notification
from .permissions import IsParent, IsChild
from .serializers import DepositSerializer, WithdrawSerializer, ScanPaySerializer , TransactionHistorySerializer, MoneyRequestCreateSerializer, MoneyRequestSerializer, ChildMoneyRequestSerializer, NotificationSerializer
import uuid
from django.conf import settings
from groq import Groq
from rest_framework import status
from rest_framework_simplejwt.tokens import RefreshToken
from django.contrib.auth import get_user_model
from rest_framework import status
from django.db import transaction
from decimal import Decimal



class DepositView(APIView):
    permission_classes = [IsAuthenticated, IsParent]

    def post(self, request):
        serializer = DepositSerializer(
            data=request.data,
            context={'request': request}
        )
        serializer.is_valid(raise_exception=True)
        wallet = serializer.save()

        return Response({
            "message": "Deposit successful",
            "balance": wallet.balance
        })


class WithdrawView(APIView):
    permission_classes = [IsAuthenticated, IsParent]

    def post(self, request):
        serializer = WithdrawSerializer(
            data=request.data,
            context={'request': request}
        )
        serializer.is_valid(raise_exception=True)
        wallet = serializer.save()

        return Response({
            "message": "Withdraw successful",
            "balance": wallet.balance
        })


class ScanPayView(APIView):
    permission_classes = [IsAuthenticated, IsChild]

    def post(self, request):
        serializer = ScanPaySerializer(
            data=request.data,
            context={'request': request}
        )
        serializer.is_valid(raise_exception=True)
        wallet = serializer.save()

        # ✅ NEW: Notify parent
        if request.user.parent:
            Notification.objects.create(
                parent=request.user.parent,
                title="Child Payment ✅",
                message=f"{request.user.username} paid ₹{request.data.get('amount')} to {request.data.get('merchant_name')}"
            )

        return Response({
            "message": "Payment successful",
            "balance": str(wallet.balance)
        })

    
#tranaction histoy api
class TransactionHistoryView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        user = request.user

        # CHILD → see own transactions
        if user.role == 'CHILD':
            transactions = Transaction.objects.filter(
                wallet=user.wallet
            ).order_by('-created_at')

        # PARENT → see child transactions
        elif user.role == 'PARENT':
            child_id = request.query_params.get('child_id')

            if not child_id:
                return Response(
                    {"error": "child_id is required"},
                    status=400
                )

            try:
                child = User.objects.get(
                    id=child_id,
                    parent=user,
                    role='CHILD'
                )
            except User.DoesNotExist:
                return Response(
                    {"error": "Invalid child"},
                    status=400
                )

            transactions = Transaction.objects.filter(
                wallet=child.wallet
            ).order_by('-created_at')

        else:
            return Response(
                {"error": "Invalid role"},
                status=403
            )

        serializer = TransactionHistorySerializer(transactions, many=True)
        return Response(serializer.data)

#order API


class MockCreateOrderView(APIView):
    permission_classes = [IsAuthenticated, IsParent]

    def post(self, request):
        amount = request.data.get("amount")

        if not amount or int(amount) <= 0:
            return Response({"error": "Invalid amount"}, status=400)

        order_id = str(uuid.uuid4())

        return Response({
            "order_id": order_id,
            "amount": amount,
            "currency": "INR",
            "status": "CREATED"
        })
from decimal import Decimal
#verify payment
class MockVerifyPaymentView(APIView):
    permission_classes = [IsAuthenticated, IsParent]

    def post(self, request):
        order_id = request.data.get("order_id")
        amount = request.data.get("amount")
        payment_status = request.data.get("payment_status")

        if payment_status != "SUCCESS":
            return Response({"error": "Payment failed"}, status=400)

        wallet = request.user.wallet
        wallet.balance += Decimal(str(amount))
        wallet.save()

        Transaction.objects.create(
            wallet=wallet,
            amount=amount,
            transaction_type="DEPOSIT",
            description="Mock payment gateway wallet top-up"
        )

        return Response({
            "message": "Payment successful",
            "balance": wallet.balance
        })

#AI section
class AIInsightView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        wallet = request.user.wallet
        transactions = Transaction.objects.filter(wallet=wallet)

        total_spent = 0
        food_spent = 0

        for tx in transactions:
            if tx.transaction_type == "PAYMENT":
                total_spent += tx.amount
                if "shop" in tx.description.lower():
                    food_spent += tx.amount

        insights = []

        if total_spent > 1000:
            insights.append("⚠️ You are spending a lot this month. Consider saving more.")

        if food_spent > total_spent * 0.5:
            insights.append("🍔 Most of your spending is on food.")

        if not insights:
            insights.append("✅ Your spending behavior looks healthy.")

        return Response({
            "total_spent": total_spent,
            "food_spent": food_spent,
            "insights": insights
        })

# this is for otp model
from .models import OTP   # your OTP model

User = get_user_model()


def generate_otp():
    return str(random.randint(100000, 999999))


def get_tokens(user):
    refresh = RefreshToken.for_user(user)
    return {
        "refresh": str(refresh),
        "access": str(refresh.access_token),
    }


# ✅ 1) SEND OTP
class SendOTPView(APIView):
    def post(self, request):
        phone = request.data.get("phone")
        purpose = request.data.get("purpose")  # "signup" or "login"

        if not phone or len(phone) != 10 or not phone.isdigit():
            return Response({"message": "Invalid phone number"}, status=400)

        if purpose not in ["signup", "login"]:
            return Response({"message": "Invalid purpose"}, status=400)

        otp_code = generate_otp()

        OTP.objects.create(phone=phone, otp=otp_code, purpose=purpose)

        # ✅ Later: integrate SMS provider
        print("OTP:", otp_code)

        return Response({"message": "OTP sent successfully ✅"}, status=200)


# ✅ 2) VERIFY OTP
class VerifyOTPView(APIView):
    def post(self, request):
        phone = request.data.get("phone")
        otp = request.data.get("otp")
        purpose = request.data.get("purpose")

        if not phone or not otp or not purpose:
            return Response({"message": "phone, otp, purpose required"}, status=400)

        try:
            record = OTP.objects.filter(
                phone=phone,
                purpose=purpose,
                is_used=False
            ).latest("created_at")
        except OTP.DoesNotExist:
            return Response({"message": "OTP not found"}, status=400)

        if record.is_expired():
            return Response({"message": "OTP expired"}, status=400)

        if record.otp != otp:
            return Response({"message": "Invalid OTP"}, status=400)

        record.is_used = True
        record.save()

        return Response({"message": "OTP verified ✅"}, status=200)


# ✅ 3) VERIFY AADHAAR (mock / simple validation)
class VerifyAadhaarView(APIView):
    def post(self, request):
        aadhaar = request.data.get("aadhaar")

        if not aadhaar or len(aadhaar) != 12 or not aadhaar.isdigit():
            return Response({"message": "Invalid Aadhaar number"}, status=400)

        # Real world: use Aadhaar provider api
        return Response({"message": "Aadhaar verified ✅", "verified": True}, status=200)

from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import AllowAny

class SignupView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        phone = request.data.get("phone")
        role = request.data.get("role")
        aadhaar = request.data.get("aadhaar")
        username = request.data.get("username")

        # ✅ normalize role (accept parent/PARENT)
        if role:
            role = role.upper()

        # ✅ validations
        if not phone or len(phone) != 10 or not phone.isdigit():
            return Response({"message": "Invalid phone"}, status=400)

        if role not in ["PARENT", "CHILD"]:
            return Response({"message": "Invalid role"}, status=400)

        if not username:
            return Response({"message": "Username is required"}, status=400)

        if not aadhaar or len(aadhaar) != 12 or not aadhaar.isdigit():
            return Response({"message": "Invalid Aadhaar"}, status=400)

        # ✅ Check OTP verified for signup
        otp_ok = OTP.objects.filter(phone=phone, purpose="signup", is_used=True).exists()
        if not otp_ok:
            return Response({"message": "OTP not verified for signup"}, status=400)

        # ✅ prevent duplicates (important)
        if User.objects.filter(username=username).exists():
            return Response({"message": "Username already exists"}, status=400)

        if User.objects.filter(phone=phone).exists():
            return Response({"message": "Phone already registered"}, status=400)

        # ✅ Create user properly (no get_or_create)
        user = User.objects.create(
            username=username,
            phone=phone,
            role=role,
            aadhaar=aadhaar,
            aadhaar_verified=True,
            phone_verified=True,
        )

        tokens = get_tokens(user)

        redirect_to = "/parent-dashboard" if user.role == "PARENT" else "/child-dashboard"

        return Response({
            "message": "Signup successful ✅",
            "tokens": tokens,
            "role": user.role,
            "redirect_to": redirect_to
        }, status=201)



# ✅ 5) LOGIN (OTP based)
class LoginView(APIView):
    def post(self, request):
        phone = request.data.get("phone")

        if not phone or len(phone) != 10:
            return Response({"message": "Invalid phone"}, status=400)

        otp_ok = OTP.objects.filter(phone=phone, purpose="login", is_used=True).exists()
        if not otp_ok:
            return Response({"message": "OTP not verified for login"}, status=400)

        try:
            user = User.objects.get(phone=phone)
        except User.DoesNotExist:
            return Response({"message": "User not found"}, status=404)

        tokens = get_tokens(user)
        redirect_to = "/parent-dashboard" if user.role == "PARENT" else "/child-dashboard"

        return Response({
            "message": "Login successful ✅",
            "tokens": tokens,
            "role": user.role,
            "redirect_to": redirect_to
        }, status=200)
    
#Dashboards (CLASS BASED + Role Based)
class ParentDashboardView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        user = request.user

        if user.role != "PARENT":
            return Response({"message": "Forbidden"}, status=403)

        # ✅ Parent wallet
        parent_wallet, _ = Wallet.objects.get_or_create(user=user)

        # ✅ Find linked child (if any)
        child = User.objects.filter(parent=user, role="CHILD").first()

        return Response({
            "message": "Parent dashboard loaded ✅",
            "role": user.role,
            "phone": user.phone,

            # ✅ IMPORTANT
            "parent_wallet_balance": str(parent_wallet.balance),

            # ✅ child_id used for transactions view
            "child_id": child.id if child else None,

            # ✅ optional: child wallet balance
            "child_wallet_balance": str(child.wallet.balance) if child and hasattr(child, "wallet") else "0.00",
        }, status=200)


class ChildDashboardView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        user = request.user

        if user.role != "CHILD":
            return Response({"message": "Forbidden"}, status=403)

        # ✅ Child wallet
        wallet, _ = Wallet.objects.get_or_create(user=user)

        return Response({
            "message": "Child dashboard loaded ✅",
            "role": user.role,
            "phone": user.phone,

            # ✅ IMPORTANT
            "wallet_balance": str(wallet.balance),
            "is_active": wallet.is_active,
        }, status=200)

class GroqChatView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        question = request.data.get("question", "").strip()

        if not question:
            return Response({"message": "Question is required"}, status=400)

        if not settings.GROQ_API_KEY:
            return Response({"message": "GROQ_API_KEY missing in settings"}, status=500)

        client = Groq(api_key=settings.GROQ_API_KEY)

        try:
            chat_completion = client.chat.completions.create(
                model="llama-3.3-70b-versatile",
                messages=[
                    {
                        "role": "system",
                        "content": (
                            "You are BuddyPay AI, a helpful assistant for teens and parents. "
                            "Give simple money tips. Keep replies short (4-8 lines)."
                        ),
                    },
                    {"role": "user", "content": question},
                ],
            )

            reply = chat_completion.choices[0].message.content
            return Response({"reply": reply}, status=200)

        except Exception as e:
            return Response({"message": "Groq error", "error": str(e)}, status=500)
        

# add money
class ParentAddMoneyView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        if request.user.role != "PARENT":
            return Response({"error": "Only parent can add money"}, status=403)

        amount = request.data.get("amount")

        try:
            amount = Decimal(str(amount))
            if amount <= 0:
                return Response({"error": "Amount must be > 0"}, status=400)
        except:
            return Response({"error": "Invalid amount"}, status=400)

        wallet, _ = Wallet.objects.get_or_create(user=request.user)
        wallet.balance += amount
        wallet.save()

        Transaction.objects.create(
            wallet=wallet,
            amount=amount,
            transaction_type="DEPOSIT",
            status="SUCCESS",
            description="Parent added money"
        )

        return Response({
            "message": "Money added successfully",
            "balance": str(wallet.balance)
        }, status=200)
        
# transfer money to child
class ParentTransferToChildView(APIView):
    permission_classes = [IsAuthenticated]

    @transaction.atomic
    def post(self, request):
        if request.user.role != "PARENT":
            return Response({"error": "Only parent can transfer"}, status=403)

        child_id = request.data.get("child_id")
        amount = request.data.get("amount")

        try:
            amount = Decimal(str(amount))
            if amount <= 0:
                return Response({"error": "Amount must be > 0"}, status=400)
        except:
            return Response({"error": "Invalid amount"}, status=400)

        try:
            child = User.objects.get(id=child_id, role="CHILD", parent=request.user)
        except User.DoesNotExist:
            return Response({"error": "Child not found / not your child"}, status=404)

        parent_wallet, _ = Wallet.objects.get_or_create(user=request.user)
        child_wallet, _ = Wallet.objects.get_or_create(user=child)

        if parent_wallet.balance < amount:
            return Response({"error": "Insufficient balance in parent wallet"}, status=400)

        # ✅ Transfer
        parent_wallet.balance -= amount
        child_wallet.balance += amount

        parent_wallet.save()
        child_wallet.save()

        # ✅ Transactions logs
        Transaction.objects.create(
            wallet=parent_wallet,
            amount=amount,
            transaction_type="WITHDRAW",
            status="SUCCESS",
            description=f"Transferred to child: {child.username}"
        )

        Transaction.objects.create(
            wallet=child_wallet,
            amount=amount,
            transaction_type="DEPOSIT",
            status="SUCCESS",
            description=f"Received from parent: {request.user.username}"
        )
        
        # ✅ NEW: Notification
        Notification.objects.create(
            parent=request.user,
            title="Transfer Successful ✅",
            message=f"You transferred ₹{amount} to {child.username}"
        )

        return Response({
            "message": "Transfer successful",
            "parent_balance": str(parent_wallet.balance),
            "child_balance": str(child_wallet.balance)
        }, status=200)

# request money from parent
class ChildRequestMoneyView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        if request.user.role != "CHILD":
            return Response({"error": "Only child can request money"}, status=403)

        if not request.user.parent:
            return Response({"error": "This child has no parent linked"}, status=400)

        serializer = MoneyRequestCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        money_request = MoneyRequest.objects.create(
            child=request.user,
            parent=request.user.parent,
            amount=serializer.validated_data["amount"],
            note=serializer.validated_data.get("note", "")
        )

        return Response({
            "message": "Money request created",
            "request_id": money_request.id
        }, status=201)

# parent view reuest list
class ParentRequestListView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        if request.user.role != "PARENT":
            return Response({"error": "Only parent can view requests"}, status=403)

        qs = MoneyRequest.objects.filter(parent=request.user).order_by("-created_at")
        serializer = MoneyRequestSerializer(qs, many=True)
        return Response(serializer.data, status=200)

# approve request
class ParentApproveRequestView(APIView):
    permission_classes = [IsAuthenticated]

    @transaction.atomic
    def post(self, request, request_id):
        if request.user.role != "PARENT":
            return Response({"error": "Only parent can approve"}, status=403)

        try:
            req = MoneyRequest.objects.select_for_update().get(id=request_id, parent=request.user)
        except MoneyRequest.DoesNotExist:
            return Response({"error": "Request not found"}, status=404)

        if req.status != "PENDING":
            return Response({"error": "Request already processed"}, status=400)

        parent_wallet, _ = Wallet.objects.get_or_create(user=request.user)
        child_wallet, _ = Wallet.objects.get_or_create(user=req.child)

        if parent_wallet.balance < req.amount:
            return Response({"error": "Insufficient parent balance"}, status=400)

        # ✅ Transfer
        parent_wallet.balance -= req.amount
        child_wallet.balance += req.amount
        parent_wallet.save()
        child_wallet.save()

        # ✅ Mark request
        req.status = "APPROVED"
        req.save()

        # ✅ Log transactions
        Transaction.objects.create(
            wallet=parent_wallet,
            amount=req.amount,
            transaction_type="WITHDRAW",
            status="SUCCESS",
            description=f"Approved request for child: {req.child.username}"
        )

        Transaction.objects.create(
            wallet=child_wallet,
            amount=req.amount,
            transaction_type="DEPOSIT",
            status="SUCCESS",
            description=f"Received from parent approval: {request.user.username}"
        )
          # ✅ NEW: Notification
        Notification.objects.create(
            parent=request.user,
            title="Request Approved ✅",
            message=f"Approved ₹{req.amount} request for {req.child.username}"
        )


        return Response({
            "message": "Request approved and money transferred",
            "parent_balance": str(parent_wallet.balance),
            "child_balance": str(child_wallet.balance)
        }, status=200)

# parent reject request
class ParentRejectRequestView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, request_id):
        if request.user.role != "PARENT":
            return Response({"error": "Only parent can reject"}, status=403)

        try:
            req = MoneyRequest.objects.get(id=request_id, parent=request.user)
        except MoneyRequest.DoesNotExist:
            return Response({"error": "Request not found"}, status=404)

        if req.status != "PENDING":
            return Response({"error": "Request already processed"}, status=400)

        req.status = "REJECTED"
        req.save()

        return Response({"message": "Request rejected"}, status=200)
        

#for child money request

class ChildMyRequestsView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        if request.user.role != "CHILD":
            return Response({"error": "Only child can view requests"}, status=403)

        qs = MoneyRequest.objects.filter(child=request.user).order_by("-created_at")
        serializer = ChildMoneyRequestSerializer(qs, many=True)
        return Response(serializer.data, status=200)
    

 #  notifications


class ParentNotificationsView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        if request.user.role != "PARENT":
            return Response({"error": "Only parent can view notifications"}, status=403)

        qs = Notification.objects.filter(parent=request.user).order_by("-created_at")[:20]
        serializer = NotificationSerializer(qs, many=True)
        return Response(serializer.data, status=200)


class MarkNotificationReadView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, id):
        if request.user.role != "PARENT":
            return Response({"error": "Only parent can mark notifications"}, status=403)

        try:
            notif = Notification.objects.get(id=id, parent=request.user)
        except Notification.DoesNotExist:
            return Response({"error": "Notification not found"}, status=404)

        notif.is_read = True
        notif.save()

        return Response({"message": "Marked as read ✅"}, status=200)