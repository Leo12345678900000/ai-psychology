export type ChatMode = 'chat' | 'agent'
export type ChatSessionSource = 'remote' | 'local_legacy' | 'draft'

export interface ApiResponse<T = unknown> {
  code?: number
  status?: string
  message?: string
  data?: T
  response?: string
  reply?: string
  answer?: string
  emotion?: string
  crisis?: boolean
  crisis_level?: string
  session_id?: string
  sources?: RagSearchResult[]
  rag_sources?: RagSearchResult[]
  ai_analysis?: AiAnalysis
  analysis?: AiAnalysis
  mode?: ChatMode
  fallback_to_chat?: boolean
  context_used?: MessageContextUsed
}

export interface AiAnalysis {
  emotionIntensity?: number
  riskLevel?: 'low' | 'medium' | 'high'
  suggestedAction?: string
  ragHit?: boolean
}

export interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  time: string
  emotion?: string
  crisis?: boolean
  feedback?: 'up' | 'down'
  mode?: ChatMode
  contextUsed?: MessageContextUsed
  ragSources?: RagSearchResult[]
  aiAnalysis?: AiAnalysis
}

export interface ChatSession {
  id: string
  userId: string
  title: string
  lastMessage: string
  messageCount: number
  lastActive: string
  mainEmotion?: string
  hasCrisis?: boolean
  source?: ChatSessionSource
  summary?: string
}

export interface MessageContextUsed {
  historyCount?: number
  usedMemory?: boolean
  usedDiary?: boolean
  usedRag?: boolean
  sessionSource?: ChatSessionSource
  summary?: string
}

export interface MemoryItem {
  id?: string | number
  content?: string
  memory?: string
  type?: string
  memory_type?: string
  importance?: number
  created_at?: string
  [key: string]: unknown
}

export interface UserMemoryProfile {
  userId: string
  profile?: Record<string, unknown>
  memories: MemoryItem[]
  emotionTrend?: Record<string, unknown>
}

export interface UserAccount {
  id: string
  username: string
  nickname: string
  password: string
  createdAt: string
}

export interface CrisisRecord {
  id: string
  userId: string
  sessionId: string
  content: string
  level: 'high' | 'medium' | 'low'
  time: string
  handled: boolean
  status?: 'pending' | 'contacted' | 'referred' | 'closed'
  handler?: string
  note?: string
  handledAt?: string
}

export interface EmotionStat {
  name: string
  value: number
}

export interface HealthStatus {
  status: string
  message?: string
  [key: string]: unknown
}

export interface RagStatus {
  status?: string
  document_count?: number
  vector_count?: number
  [key: string]: unknown
}

export interface RagSearchResult {
  content?: string
  text?: string
  score?: number
  similarity?: number
  relevance_score?: number
  metadata?: Record<string, unknown>
  [key: string]: unknown
}

export interface AgentTool {
  name: string
  description?: string
  [key: string]: unknown
}

export interface EmotionDiary {
  id: string
  userId: string
  date: string
  mood: string
  moodScore: number
  stressScore: number
  sleepHours?: number
  triggers: string[]
  content: string
  aiSuggestion?: string
  createdAt: string
}
