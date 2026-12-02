from django.contrib import admin
from .models import Service, ClientInteraction, AIConfig

@admin.register(Service)
class ServiceAdmin(admin.ModelAdmin):
    list_display = ['title', 'service_type', 'order', 'is_active']
    list_editable = ['order', 'is_active']
    prepopulated_fields = {'slug': ('title',)}

@admin.register(ClientInteraction)
class ClientInteractionAdmin(admin.ModelAdmin):
    """Keep opt-in chat transcripts visible only to superusers, as read-only records."""

    list_display = ["session_id", "timestamp"]
    fields = ["session_id", "message", "sentiment", "ai_response", "timestamp"]
    readonly_fields = fields

    def has_view_permission(self, request, obj=None):
        return request.user.is_superuser

    def has_add_permission(self, request):
        return False

    def has_change_permission(self, request, obj=None):
        # Transcripts are audit records, not admin-editable content.
        return False

    def has_delete_permission(self, request, obj=None):
        # Superusers may remove records to honor approved retention requests.
        return request.user.is_superuser

@admin.register(AIConfig)
class AIConfigAdmin(admin.ModelAdmin):
    list_display = ['name', 'is_enabled']
