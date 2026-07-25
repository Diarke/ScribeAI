import json

from app.services.ai_providers import get_llm_provider

CLEAN_TRANSCRIPT_SYSTEM = """Ты — редактор транскриптов телефонных звонков менеджеров по продажам с клиентами в Казахстане. Разговоры часто содержат смешение казахского и русского языков (код-свитчинг), а также ошибки распознавания речи (STT).

Твоя задача — исправить транскрипт:
- Убрать явные ошибки распознавания речи (повторы, оборванные слова, шум, распознанный как текст).
- Сохранить смысл и структуру разговора реплика за репликой.
- Не переводить казахские фразы на русский — оставляй язык оригинала.
- Не добавлять информацию, которой не было в оригинале.
- Не менять факты (цифры, даты, имена).

Верни только исправленный текст транскрипта, без комментариев и пояснений."""

EXTRACT_ANALYSIS_SYSTEM = """Ты — AI-аналитик отдела продаж. Тебе дают транскрипт звонка менеджера с клиентом. Извлеки из него ключевые коммерческие данные.

Верни СТРОГО валидный JSON-объект со следующими полями, без каких-либо пояснений или текста вне JSON:
{
  "budget_min": <число или null>,
  "budget_max": <число или null>,
  "pain_points": [<строки — боли клиента>],
  "objections": [<строки — возражения клиента>],
  "next_steps": [<строки — следующие шаги по итогам звонка>]
}

Если бюджет не упоминался, используй null для budget_min и budget_max. Если каких-то данных нет в разговоре — верни пустой список []. Не придумывай информацию, которой не было в транскрипте."""

GENERATE_PROPOSAL_SYSTEM = """Ты — менеджер по продажам, который готовит черновик коммерческого предложения (КП) для клиента на основе состоявшегося звонка. Пиши на русском языке деловым, но не сухим тоном.

КП должно состоять из 3-4 абзацев: приветствие и благодарность за звонок; предложение решения под озвученные боли клиента; ответ на возражения (если были) и условия под названный бюджет; призыв к следующему шагу.

Верни только текст предложения, без заголовков вроде "Коммерческое предложение" и без пояснений."""

CHAT_REPLY_SYSTEM = """Ты — AI-ассистент менеджера по продажам ScribeAI. Ты отвечаешь на вопросы о конкретном клиенте, опираясь ТОЛЬКО на предоставленный контекст (данные клиента и содержание всех звонков с ним). Отвечай кратко и по делу, на русском языке. Если в контексте нет ответа на вопрос — честно скажи об этом, не выдумывай факты."""


async def clean_transcript(raw_text: str) -> str:
    """Cleans STT noise / code-switching artifacts out of a raw transcript."""
    provider = get_llm_provider()
    prompt = f"Исходный транскрипт:\n\n{raw_text}"
    cleaned = await provider.complete(prompt, system=CLEAN_TRANSCRIPT_SYSTEM)
    return cleaned.strip()


async def extract_analysis(transcript: str) -> dict:
    """Extracts budget / pain points / objections / next steps as strict JSON."""
    provider = get_llm_provider()
    prompt = f"Транскрипт звонка:\n\n{transcript}"
    return await provider.complete_json(prompt, system=EXTRACT_ANALYSIS_SYSTEM)


async def generate_proposal(client_data: dict, analysis: dict) -> str:
    """Generates a commercial proposal draft from the client profile + call analysis."""
    provider = get_llm_provider()
    prompt = (
        "Данные о клиенте:\n"
        f"{json.dumps(client_data, ensure_ascii=False, indent=2)}\n\n"
        "Анализ звонка:\n"
        f"{json.dumps(analysis, ensure_ascii=False, indent=2)}"
    )
    proposal = await provider.complete(prompt, system=GENERATE_PROPOSAL_SYSTEM)
    return proposal.strip()


async def chat_reply(client_context: str, chat_history: list, user_message: str) -> str:
    """Answers a manager's question about a client, grounded in prior chat + client context."""
    provider = get_llm_provider()

    history_text = "\n".join(
        f"{'Менеджер' if message.get('role') == 'user' else 'Ассистент'}: {message.get('content', '')}"
        for message in chat_history
    )

    prompt = (
        f"Контекст по клиенту:\n{client_context}\n\n"
        f"История переписки:\n{history_text or '(пока пусто)'}\n\n"
        f"Новый вопрос менеджера: {user_message}"
    )
    reply = await provider.complete(prompt, system=CHAT_REPLY_SYSTEM)
    return reply.strip()
