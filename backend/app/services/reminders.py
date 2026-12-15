import smtplib
from email.message import EmailMessage

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.models.operations import ReminderLog
from app.models.subscription import Subscription
from app.schemas.operations import ReminderItem, ReminderTriggerResponse
from app.services.dates import days_until, is_within_next_30_days, today_ist
from app.services.finance import round_inr


def trigger_renewal_reminders(db: Session, recipient_email: str) -> ReminderTriggerResponse:
    settings = get_settings()
    ref_today = today_ist()

    active_subs = db.scalars(
        select(Subscription)
        .where(Subscription.subscription_status == "Active")
        .order_by(Subscription.next_renewal_date.asc())
    ).all()

    due_subs = [s for s in active_subs if is_within_next_30_days(s.next_renewal_date, ref_today)]
    smtp_configured = bool(settings.smtp_host and settings.smtp_user and settings.smtp_password)
    mode = "SMTP" if smtp_configured else "DRY_RUN"

    items: list[ReminderItem] = []
    for s in due_subs:
        days_left = days_until(s.next_renewal_date, ref_today)
        if smtp_configured:
            msg = EmailMessage()
            msg["Subject"] = f"[PayAssured IT] Renewal Reminder: {s.subscription_name} in {days_left} days"
            msg["From"] = settings.smtp_from_email
            msg["To"] = recipient_email
            msg.set_content(
                f"Subscription: {s.subscription_name} ({s.service_provider})\n"
                f"Next Renewal Date: {s.next_renewal_date.isoformat()}\n"
                f"Cost: INR {round_inr(s.subscription_cost)}\n"
                f"Auto-Renewal: {'Enabled' if s.auto_renewal else 'Disabled'}\n"
            )
            with smtplib.SMTP(settings.smtp_host, settings.smtp_port, timeout=10) as server:
                server.starttls()
                server.login(settings.smtp_user, settings.smtp_password)
                server.send_message(msg)

        db.add(
            ReminderLog(
                subscription_id=s.id,
                recipient_email=recipient_email,
                days_until_renewal=days_left,
                delivery_mode=mode,
            )
        )
        items.append(
            ReminderItem(
                subscription_id=s.id,
                subscription_name=s.subscription_name,
                service_provider=s.service_provider,
                next_renewal_date=s.next_renewal_date,
                days_until_renewal=days_left,
                subscription_cost=round_inr(s.subscription_cost),
                delivery_mode=mode,  # type: ignore[arg-type]
            )
        )

    db.commit()
    return ReminderTriggerResponse(
        delivery_mode=mode,  # type: ignore[arg-type]
        recipient_email=recipient_email,
        reminders_processed=len(items),
        items=items,
    )
