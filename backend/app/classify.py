"""Category classification: LLM when configured, keyword rules otherwise."""
from __future__ import annotations

import pandas as pd

from .config import Settings
from .llm import Classification, LLMClient, MessageToClassify

KEYWORDS: dict[str, tuple[str, ...]] = {
    "refund": (
        "refund", "money back", "bargasht", "pas bedid",
        "مرجوع", "بازگشت وجه", "برگشت پول", "پول برنگشته", "استرداد", "عودت",
    ),
    "payment": (
        "payment", "paid", "charged", "card", "wallet", "invoice", "factor", "pardakht",
        "do bar az hesabam kam", "dobar az hesabam kam", "do bar kam shode",
        "پرداخت", "برداشت", "کارت", "کیف پول", "فاکتور", "تراکنش", "درگاه",
    ),
    "delivery": (
        "delivery", "deliver", "arrive", "arrived", "shipping", "courier", "tracking", "package", "parcel",
        "tahvil", "ersal", "post",
        "ارسال", "تحویل", "مرسوله", "پیک", "بسته", "پست", "کد رهگیری",
    ),
    "product_quality": (
        "product", "device", "broken", "damaged", "defective", "quality", "fake", "not working", "wrong item",
        "different item", "manual", "install", "colour", "color", "kharab", "rang", "taviz",
        "خراب", "شکسته", "کیفیت", "معیوب", "تقلبی", "کار نمی", "رنگ", "لک", "راهنما",
        "نصب", "مشخصات", "تعویض", "بو ", "کالا", "دستگاه",
    ),
    "account": (
        "account", "password", "login", "log in", "sign in", "otp", "hesab", "ramz",
        "حساب", "رمز", "ورود", "پسورد", "کد تایید", "شماره موبایل",
    ),
}

CATEGORY_ORDER: tuple[str, ...] = ("refund", "payment", "account", "product_quality", "delivery")

HIGH_SEVERITY_PHRASES: tuple[str, ...] = (
    "charged twice", "charged two times", "double charge", "duplicate charge",
    "unauthorized", "not authorized", "unknown login", "account taken over", "hacked",
    "marked delivered", "says delivered", "delivered but", "never received",
    "dangerous", "unsafe", "caught fire", "electric shock", "smoke", "exploded",
    "دوبار برداشت", "دو بار برداشت", "دوبار کم", "دو بار کم", "دوبار پرداخت",
    "تراکنش غیرمجاز", "برداشت غیرمجاز", "ورود ناشناس", "هک شده", "هک شده",
    "تحویل شده ولی", "تحویل خورده", "به دستم نرسیده", "دریافت نکردم",
    "خطرناک", "ناایمن", "آتش گرفت", "برق گرفت", "دود کرد", "منفجر شد",
    "do bar bardasht", "dobar bardasht", "hesab hack", "tahvil shode vali",
    "do bar az hesabam kam", "dobar az hesabam kam", "do bar kam shode",
)


def has_critical_content(subject: str, body: str) -> bool:
    text = f"{subject} {body}".lower()
    return any(phrase in text for phrase in HIGH_SEVERITY_PHRASES)


def classify_keywords(subject: str, body: str, severity_hint: str = "") -> Classification:
    text = f"{subject} {body}".lower()
    category = "other"
    for category in CATEGORY_ORDER:
        if any(word in text for word in KEYWORDS[category]):
            break
    else:
        category = "other"

    hint = str(severity_hint).strip().lower()
    if has_critical_content(subject, body):
        severity = "high"
    elif hint in {"low", "medium"}:
        severity = hint
    else:
        # A high hint without critical evidence is not enough to create an
        # urgent alert when the model is unavailable or returns invalid data.
        severity = "medium"
    return Classification(category=category, severity=severity)


def classify_messages(df: pd.DataFrame, settings: Settings) -> pd.Series:
    """Return a validated category/severity classification per row."""
    fallback = pd.Series(
        [
            classify_keywords(subject, body, hint)
            for subject, body, hint in zip(df["subject"], df["body"], df["severity_hint"])
        ],
        index=df.index,
        dtype=object,
    )
    if not settings.llm_base_url:
        return fallback

    client = LLMClient(settings)
    batch = [
        MessageToClassify(message_id=m, subject=s, body=b)
        for m, s, b in zip(df["message_id"], df["subject"], df["body"])
    ]
    results = client.classify(batch)
    return pd.Series(
        [
            # Only explicit critical content is immutable. severity_hint remains a hint
            # and may be corrected by a valid model result.
            rule if has_critical_content(subject, body) else results.get(mid, rule)
            for mid, subject, body, rule in zip(
                df["message_id"], df["subject"], df["body"], fallback
            )
        ],
        index=df.index,
        dtype=object,
    )
