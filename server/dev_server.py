#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
心语 AI 心理助手 - 开发联调后端
与 Vue 前端 (ai-psychology) 对接，API 形态兼容 emotional_chat。
若 emotional_chat 完整版因依赖无法启动，可先运行本服务完成联调。

用法:
  python dev_server.py
  或: .\\scripts\\start-backend.ps1 -Dev
"""

from __future__ import annotations

import json
import os
import re
import uuid
from datetime import datetime
from pathlib import Path
from typing import Any, Dict, List, Optional

import uvicorn
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

# 优先读取 emotional_chat 的配置（可通过 EMOTIONAL_CHAT_ROOT 指定）
_PROJECT_ROOT = Path(__file__).resolve().parent.parent
_EMOTIONAL_CHAT_FROM_ENV = os.getenv("EMOTIONAL_CHAT_ROOT", "").strip()
EMOTIONAL_CHAT_ROOT = (
    Path(_EMOTIONAL_CHAT_FROM_ENV).expanduser()
    if _EMOTIONAL_CHAT_FROM_ENV
    else _PROJECT_ROOT.parent / "emotional_chat"
)
ENV_CANDIDATES = [
    EMOTIONAL_CHAT_ROOT / "config.env",
    _PROJECT_ROOT / ".env.development",
]
for env_file in ENV_CANDIDATES:
    if env_file.exists():
        load_dotenv(env_file)
        break

LLM_API_KEY = (
    os.getenv("LLM_API_KEY")
    or os.getenv("DASHSCOPE_API_KEY")
    or os.getenv("OPENAI_API_KEY")
)
LLM_BASE_URL = os.getenv(
    "LLM_BASE_URL",
    os.getenv("API_BASE_URL", "https://dashscope.aliyuncs.com/compatible-mode/v1"),
)
DEFAULT_MODEL = os.getenv("DEFAULT_MODEL", "qwen-plus")
HOST = os.getenv("HOST", "0.0.0.0")
PORT = int(os.getenv("PORT", "8000"))

app = FastAPI(
    title="心语 Dev API",
    description="ai-psychology 开发联调后端（兼容 emotional_chat 主要接口）",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

SESSIONS: Dict[str, List[Dict[str, Any]]] = {}

CRISIS_KEYWORDS = {
    "high": ["自杀", "不想活", "结束生命", "自残", "割腕"],
    "medium": ["绝望", "活不下去", "没有意义", "想死"],
    "low": ["极度抑郁", "崩溃", "撑不下去"],
}

EMOTION_KEYWORDS = {
    "焦虑": ["焦虑", "担心", "紧张", "不安", "害怕"],
    "悲伤": ["难过", "悲伤", "哭", "失落", "伤心"],
    "愤怒": ["生气", "愤怒", "烦", "火大", "讨厌"],
    "开心": ["开心", "高兴", "快乐", "幸福", "满足"],
    "压力": ["压力", "累", "加班", "忙", "疲惫"],
}


class ChatRequest(BaseModel):
    message: str
    user_id: Optional[str] = None
    session_id: Optional[str] = None
    deep_think: Optional[bool] = False


class RagSearchRequest(BaseModel):
    query: Optional[str] = None
    text: Optional[str] = None


def now_str() -> str:
    return datetime.now().strftime("%Y-%m-%d %H:%M:%S")


def detect_emotion(text: str) -> str:
    for emotion, words in EMOTION_KEYWORDS.items():
        if any(w in text for w in words):
            return emotion
    return "中性"


def detect_crisis(text: str) -> tuple[bool, Optional[str]]:
    for level, words in CRISIS_KEYWORDS.items():
        if any(w in text for w in words):
            return True, level
    return False, None


def ensure_session(session_id: Optional[str], user_id: Optional[str]) -> str:
    sid = session_id or str(uuid.uuid4())
    if sid not in SESSIONS:
        SESSIONS[sid] = []
    return sid


def append_message(session_id: str, role: str, content: str, **extra: Any) -> None:
    SESSIONS.setdefault(session_id, []).append(
        {
            "id": str(uuid.uuid4()),
            "role": role,
            "content": content,
            "time": now_str(),
            **extra,
        }
    )


def rule_based_reply(message: str, emotion: str, crisis: bool) -> str:
    if crisis:
        return (
            "我能感受到你现在非常痛苦，这一定很难熬。"
            "请你知道，你并不孤单。若你有伤害自己的想法，请立即联系专业人士，"
            "或拨打心理援助热线 **12356**、急救电话 **120**。"
            "我愿意继续陪伴你，你可以告诉我此刻最需要的是什么。"
        )
    replies = {
        "焦虑": "听起来你最近承受了不少压力。焦虑是身体在提醒我们需要被看见和照顾。你愿意多说一点，是什么让你感到不安吗？",
        "悲伤": "谢谢你愿意把感受告诉我。难过的时候不需要强迫自己立刻好起来，我会在这里倾听你。",
        "愤怒": "愤怒背后往往藏着被忽视的需要。我们可以一起慢慢梳理，是什么触发了这种感受？",
        "开心": "很高兴听到你有这样的时刻！分享快乐也是一种自我关怀，想多聊聊发生了什么吗？",
        "压力": "长期压力确实会消耗人。也许我们可以从小事开始，找一两个让你稍微放松的方法。",
    }
    return replies.get(
        emotion,
        "谢谢你愿意和我分享。无论你想聊什么，我都会认真倾听。可以告诉我，最近最困扰你的是什么吗？",
    )


async def llm_reply(message: str, emotion: str, deep_think: bool) -> Optional[str]:
    if not LLM_API_KEY or LLM_API_KEY.startswith("your_"):
        return None
    try:
        from openai import OpenAI

        client = OpenAI(api_key=LLM_API_KEY, base_url=LLM_BASE_URL)
        system_prompt = (
            "你是「心语」，一位温暖、专业、有共情力的心理陪伴助手。"
            "请用中文回复，语气柔和，避免医疗诊断，必要时提醒寻求专业帮助。"
        )
        if deep_think:
            system_prompt += "请进行更深入的分析，但仍保持简洁、可理解。"
        if emotion != "中性":
            system_prompt += f" 用户当前情绪倾向：{emotion}。"

        resp = client.chat.completions.create(
            model=DEFAULT_MODEL,
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": message},
            ],
            temperature=0.7,
            max_tokens=800,
        )
        content = resp.choices[0].message.content
        return content.strip() if content else None
    except Exception as exc:
        print(f"[dev_server] LLM 调用失败，使用规则回复: {exc}")
        return None


async def build_chat_response(req: ChatRequest) -> Dict[str, Any]:
    message = req.message.strip()
    if not message:
        raise HTTPException(status_code=400, detail="消息不能为空")

    emotion = detect_emotion(message)
    crisis, crisis_level = detect_crisis(message)
    session_id = ensure_session(req.session_id, req.user_id)

    append_message(session_id, "user", message, emotion=emotion, crisis=crisis)

    reply = await llm_reply(message, emotion, bool(req.deep_think))
    if not reply:
        reply = rule_based_reply(message, emotion, crisis)

    append_message(
        session_id,
        "assistant",
        reply,
        emotion=emotion,
        crisis=crisis,
    )

    return {
        "response": reply,
        "reply": reply,
        "emotion": emotion,
        "crisis": crisis,
        "crisis_level": crisis_level,
        "session_id": session_id,
    }


@app.get("/")
async def root() -> Dict[str, Any]:
    return {
        "message": "心语 Dev API - ai-psychology 联调服务",
        "version": "1.0.0",
        "mode": "llm" if LLM_API_KEY and not LLM_API_KEY.startswith("your_") else "rule",
        "features": ["chat", "agent/chat", "sessions", "rag", "health"],
    }


@app.get("/health")
async def health() -> Dict[str, Any]:
    return {
        "status": "healthy",
        "service": "xinyu-dev-api",
        "llm_configured": bool(LLM_API_KEY and not LLM_API_KEY.startswith("your_")),
    }


@app.post("/chat")
async def chat(req: ChatRequest) -> Dict[str, Any]:
    return await build_chat_response(req)


@app.post("/agent/chat")
async def agent_chat(req: ChatRequest) -> Dict[str, Any]:
    return await build_chat_response(req)


@app.get("/sessions/{session_id}/history")
async def session_history(session_id: str) -> Dict[str, Any]:
    messages = SESSIONS.get(session_id, [])
    return {"data": messages, "session_id": session_id, "count": len(messages)}


@app.get("/rag/status")
async def rag_status() -> Dict[str, Any]:
    return {
        "status": "就绪",
        "document_count": 3,
        "vector_count": 128,
        "mode": "dev-mock",
    }


@app.post("/rag/search")
async def rag_search(req: RagSearchRequest) -> List[Dict[str, Any]]:
    q = (req.query or req.text or "").strip()
    if not q:
        return []
    samples = [
        "深呼吸放松法：吸气4秒，屏息4秒，呼气6秒，重复5次。",
        "CBT 认知重构：识别自动负向思维，寻找更平衡的解释。",
        "焦虑时可将注意力锚定在当下五感，帮助从反刍中抽离。",
    ]
    return [
        {"content": text, "score": round(0.95 - i * 0.08, 2), "text": text}
        for i, text in enumerate(samples)
        if any(k in text for k in re.findall(r"[\u4e00-\u9fff]+", q)[:2]) or i == 0
    ]


@app.get("/agent/tools")
async def agent_tools() -> Dict[str, Any]:
    tools = [
        {"name": "emotion_analysis", "description": "分析用户情绪状态"},
        {"name": "crisis_detection", "description": "检测危机关键词并触发安全提示"},
        {"name": "rag_search", "description": "检索心理健康知识库"},
        {"name": "session_memory", "description": "维护会话上下文"},
    ]
    return {"tools": tools}


if __name__ == "__main__":
    print("=" * 60)
    print("心语 Dev API 启动中...")
    print(f"地址: http://localhost:{PORT}")
    print(f"文档: http://localhost:{PORT}/docs")
    if not LLM_API_KEY or LLM_API_KEY.startswith("your_"):
        print("提示: 未配置 LLM_API_KEY，将使用规则回复（仍可联调前端）")
        print(f"请在 {EMOTIONAL_CHAT_ROOT / 'config.env'} 中配置密钥")
    print("=" * 60)
    uvicorn.run(app, host=HOST, port=PORT, log_level="info")
