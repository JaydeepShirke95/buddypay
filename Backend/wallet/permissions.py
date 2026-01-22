from rest_framework.permissions import BasePermission


class IsParent(BasePermission):
    """
    Allows access only to Parent users
    """
    def has_permission(self, request, view):
        return (
            request.user.is_authenticated
            and request.user.role == 'PARENT'
        )


class IsChild(BasePermission):
    """
    Allows access only to Child users
    """
    def has_permission(self, request, view):
        return (
            request.user.is_authenticated
            and request.user.role == 'CHILD'
        )
