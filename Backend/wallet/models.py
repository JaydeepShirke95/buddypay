from django.contrib.auth.models import AbstractUser
from django.db import models
from django.conf import settings
from django.utils import timezone
from datetime import timedelta


# -------------------
# Custom User Model
# -------------------
class User(AbstractUser):
    ROLE_CHOICES = (
        ("PARENT", "Parent"),
        ("CHILD", "Child"),
    )

    role = models.CharField(max_length=10, choices=ROLE_CHOICES, default="CHILD")

    # ✅ phone for OTP login/signup
    phone = models.CharField(max_length=10, unique=True, null=True, blank=True)

    # ✅ Aadhaar verification fields
    aadhaar = models.CharField(max_length=12, blank=True, null=True)
    aadhaar_verified = models.BooleanField(default=False)
    phone_verified = models.BooleanField(default=False)

    # ✅ parent-child relationship (only for CHILD users)
    parent = models.ForeignKey(
        "self",
        on_delete=models.SET_NULL,   # ✅ better than CASCADE
        null=True,
        blank=True,
        related_name="children"
    )

    def save(self, *args, **kwargs):
        # ✅ Parent should never have parent
        if self.role == "PARENT":
            self.parent = None
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.username} ({self.role})"


# -------------------
# Wallet Model
# -------------------
class Wallet(models.Model):
    user = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)

    balance = models.DecimalField(max_digits=10, decimal_places=2, default=0.00)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Wallet - {self.user.username}"


# -------------------
# Transaction Model
# -------------------
class Transaction(models.Model):
    TRANSACTION_TYPE = (
        ("DEPOSIT", "Deposit"),
        ("WITHDRAW", "Withdraw"),
        ("PAYMENT", "Payment"),
    )

    STATUS = (
        ("SUCCESS", "Success"),
        ("FAILED", "Failed"),
    )

    wallet = models.ForeignKey(Wallet, on_delete=models.CASCADE, related_name="transactions")
    amount = models.DecimalField(max_digits=10, decimal_places=2)
    transaction_type = models.CharField(max_length=10, choices=TRANSACTION_TYPE)
    status = models.CharField(max_length=10, choices=STATUS, default="SUCCESS")
    description = models.CharField(max_length=255, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.transaction_type} | {self.amount}"


# -------------------
# Merchant Model
# -------------------
class Merchant(models.Model):
    name = models.CharField(max_length=100)
    merchant_code = models.CharField(max_length=50, unique=True)
    is_active = models.BooleanField(default=True)

    def __str__(self):
        return f"{self.name} ({self.merchant_code})"


# -------------------
# OTP Model
# -------------------
class OTP(models.Model):
    PURPOSE_CHOICES = (
        ("signup", "Signup"),
        ("login", "Login"),
    )

    phone = models.CharField(max_length=10)
    otp = models.CharField(max_length=6)
    purpose = models.CharField(max_length=20, choices=PURPOSE_CHOICES)

    is_used = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    def is_expired(self):
        return timezone.now() > self.created_at + timedelta(minutes=5)

    def __str__(self):
        return f"{self.phone} - {self.purpose}"

# -------------------
# Money Request Model (Child -> Parent)
# -------------------
class MoneyRequest(models.Model):
    STATUS_CHOICES = (
        ("PENDING", "Pending"),
        ("APPROVED", "Approved"),
        ("REJECTED", "Rejected"),
    )

    child = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="money_requests"
    )
    parent = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="received_requests"
    )

    amount = models.DecimalField(max_digits=10, decimal_places=2)
    note = models.CharField(max_length=255, blank=True, null=True)

    status = models.CharField(max_length=10, choices=STATUS_CHOICES, default="PENDING")
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Request {self.amount} from {self.child.username} -> {self.parent.username} ({self.status})"

# real time notification
class Notification(models.Model):
    parent = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="notifications"
    )
    title = models.CharField(max_length=200)
    message = models.TextField()
    is_read = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.parent.phone} - {self.title}"