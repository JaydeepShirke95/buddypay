from rest_framework import serializers
from django.db import transaction

from .models import User, Wallet, Transaction, Merchant, MoneyRequest, Notification


# -------------------------
# PARENT: DEPOSIT
# -------------------------
class DepositSerializer(serializers.Serializer):
    child_id = serializers.IntegerField()
    amount = serializers.DecimalField(max_digits=10, decimal_places=2)

    def validate(self, attrs):
        request = self.context['request']

        if request.user.role != 'PARENT':
            raise serializers.ValidationError("Only parents can deposit")

        if attrs['amount'] <= 0:
            raise serializers.ValidationError("Amount must be greater than 0")

        try:
            child = User.objects.get(
                id=attrs['child_id'],
                role='CHILD',
                parent=request.user
            )
        except User.DoesNotExist:
            raise serializers.ValidationError("Invalid child")

        attrs['child'] = child
        return attrs

    def create(self, validated_data):
        child = validated_data['child']
        amount = validated_data['amount']

        with transaction.atomic():
            wallet = child.wallet
            wallet.balance += amount
            wallet.save()

            Transaction.objects.create(
                wallet=wallet,
                amount=amount,
                transaction_type='DEPOSIT',
                description='Parent deposited money'
            )

        return wallet


# -------------------------
# PARENT: WITHDRAW
# -------------------------
class WithdrawSerializer(serializers.Serializer):
    child_id = serializers.IntegerField()
    amount = serializers.DecimalField(max_digits=10, decimal_places=2)

    def validate(self, attrs):
        request = self.context['request']

        if request.user.role != 'PARENT':
            raise serializers.ValidationError("Only parents can withdraw")

        if attrs['amount'] <= 0:
            raise serializers.ValidationError("Amount must be greater than 0")

        try:
            child = User.objects.get(
                id=attrs['child_id'],
                role='CHILD',
                parent=request.user
            )
        except User.DoesNotExist:
            raise serializers.ValidationError("Invalid child")

        if child.wallet.balance < attrs['amount']:
            raise serializers.ValidationError("Insufficient balance")

        attrs['child'] = child
        return attrs

    def create(self, validated_data):
        child = validated_data['child']
        amount = validated_data['amount']

        with transaction.atomic():
            wallet = child.wallet
            wallet.balance -= amount
            wallet.save()

            Transaction.objects.create(
                wallet=wallet,
                amount=amount,
                transaction_type='WITHDRAW',
                description='Parent withdrew money'
            )

        return wallet


# -------------------------
# CHILD: SCAN & PAY
# -------------------------
class ScanPaySerializer(serializers.Serializer):
    merchant_code = serializers.CharField()
    amount = serializers.DecimalField(max_digits=10, decimal_places=2)

    def validate(self, attrs):
        user = self.context['request'].user

        if user.role != 'CHILD':
            raise serializers.ValidationError("Only children can pay")

        wallet = user.wallet

        if not wallet.is_active:
            raise serializers.ValidationError("Wallet blocked")

        if attrs['amount'] <= 0:
            raise serializers.ValidationError("Invalid amount")

        if wallet.balance < attrs['amount']:
            raise serializers.ValidationError("Insufficient balance")

        try:
            merchant = Merchant.objects.get(
                merchant_code=attrs['merchant_code'],
                is_active=True
            )
        except Merchant.DoesNotExist:
            raise serializers.ValidationError("Invalid merchant")

        attrs['merchant'] = merchant
        return attrs

    def create(self, validated_data):
        user = self.context['request'].user
        wallet = user.wallet
        amount = validated_data['amount']
        merchant = validated_data['merchant']

        with transaction.atomic():
            wallet.balance -= amount
            wallet.save()

            Transaction.objects.create(
                wallet=wallet,
                amount=amount,
                transaction_type='PAYMENT',
                description=f"Paid to {merchant.name}"
            )

        return wallet

#transaction history
class TransactionHistorySerializer(serializers.ModelSerializer):
    class Meta:
        model = Transaction
        fields = [
            'id',
            'amount',
            'transaction_type',
            'description',
            'created_at',
        ]


        # money request
class MoneyRequestCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = MoneyRequest
        fields = ["amount", "note"]


class MoneyRequestSerializer(serializers.ModelSerializer):
    child_name = serializers.CharField(source="child.username", read_only=True)

    class Meta:
        model = MoneyRequest
        fields = ["id", "child", "child_name", "amount", "note", "status", "created_at"]
        read_only_fields = ["id", "child", "child_name", "status", "created_at"]

class ChildMoneyRequestSerializer(serializers.ModelSerializer):
    class Meta:
        model = MoneyRequest
        fields = ["id", "amount", "note", "status", "created_at"]

class NotificationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Notification
        fields = ["id", "title", "message", "is_read", "created_at"]