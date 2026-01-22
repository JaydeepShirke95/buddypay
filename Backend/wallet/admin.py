from django.contrib import admin
from .models import User, Wallet, Transaction, Merchant


@admin.register(User)
class UserAdmin(admin.ModelAdmin):
    # ✅ removed "parent" because it's not in your User model
    # ✅ changed "username" -> "phone" (if your User model uses phone)
    list_display = ('phone', 'role')
    list_filter = ('role',)


@admin.register(Wallet)
class WalletAdmin(admin.ModelAdmin):
    list_display = ('user', 'balance', 'is_active')
    list_filter = ('is_active',)


@admin.register(Transaction)
class TransactionAdmin(admin.ModelAdmin):
    list_display = ('wallet', 'amount', 'transaction_type', 'created_at')
    list_filter = ('transaction_type',)


@admin.register(Merchant)
class MerchantAdmin(admin.ModelAdmin):
    list_display = ('name', 'merchant_code', 'is_active')
    list_filter = ('is_active',)
