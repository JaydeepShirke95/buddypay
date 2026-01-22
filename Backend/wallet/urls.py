from django.urls import path
from .views import (
    DepositView,
    WithdrawView,
    ScanPayView,
    TransactionHistoryView,
    MockCreateOrderView, MockVerifyPaymentView,
    AIInsightView,
    SendOTPView,
    VerifyOTPView,
    VerifyAadhaarView,
    SignupView,
    LoginView,
    ParentDashboardView,
    ChildDashboardView,
    GroqChatView,
    ParentAddMoneyView,
    ParentTransferToChildView,
    ChildRequestMoneyView,
    ParentRequestListView,
    ParentApproveRequestView,
    ParentRejectRequestView,
    ChildMyRequestsView,
    ParentNotificationsView, MarkNotificationReadView,
)

urlpatterns = [
    path('deposit/', DepositView.as_view()),
    path('withdraw/', WithdrawView.as_view()),
    path('scan-pay/', ScanPayView.as_view()),
    path('transactions/', TransactionHistoryView.as_view()),
    path("mock/create-order/", MockCreateOrderView.as_view()),
    path("mock/verify/", MockVerifyPaymentView.as_view()),
    path("ai/insights/", AIInsightView.as_view()),
    
      # ✅ AUTH
    path("auth/send-otp/", SendOTPView.as_view()),
    path("auth/verify-otp/", VerifyOTPView.as_view()),
    path("auth/signup/", SignupView.as_view()),
    path("auth/login/", LoginView.as_view()),

    # ✅ KYC
    path("kyc/verify-aadhaar/", VerifyAadhaarView.as_view()),

    # ✅ Dashboards
    path("parent/dashboard/", ParentDashboardView.as_view()),
    path("child/dashboard/", ChildDashboardView.as_view()),
    path("ai/chat/", GroqChatView.as_view()),
   # features of parent
    path("parent/add-money/", ParentAddMoneyView.as_view()),
    path("parent/transfer/", ParentTransferToChildView.as_view()),

    path("child/request-money/", ChildRequestMoneyView.as_view()),

    path("parent/requests/", ParentRequestListView.as_view()),
    path("parent/requests/<int:request_id>/approve/", ParentApproveRequestView.as_view()),
    path("parent/requests/<int:request_id>/reject/", ParentRejectRequestView.as_view()),
    path("child/my-requests/", ChildMyRequestsView.as_view()),
    path("parent/notifications/", ParentNotificationsView.as_view()),
    path("parent/notifications/<int:id>/read/", MarkNotificationReadView.as_view()),
]
