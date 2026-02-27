'use client'

import React, { useState, useEffect, useRef, useCallback } from 'react'
import { callAIAgent, extractText } from '@/lib/aiAgent'
import { cn, generateUUID } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion'
import { Separator } from '@/components/ui/separator'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import {
  Loader2,
  Send,
  X,
  Search,
  Phone,
  PhoneOff,
  Mic,
  MicOff,
  MessageCircle,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  Headphones,
  Shield,
  Minimize2,
  TicketCheck,
  User
} from 'lucide-react'
import { HiOutlineChatBubbleLeftRight, HiOutlineEnvelope, HiOutlinePhone } from 'react-icons/hi2'

// ─── Constants ──────────────────────────────────────────────────────
const CHAT_AGENT_ID = '69a0de80d11bf64d49c05439'
const EMAIL_AGENT_ID = '69a0de81d8049284e8798d09'
const VOICE_AGENT_ID = '69a0de82a7e3fd809475a6c6'

const THEME_VARS = {
  '--background': '0 0% 100%',
  '--foreground': '222 47% 11%',
  '--card': '0 0% 98%',
  '--card-foreground': '222 47% 11%',
  '--primary': '222 47% 11%',
  '--primary-foreground': '210 40% 98%',
  '--secondary': '210 40% 96%',
  '--secondary-foreground': '222 47% 11%',
  '--accent': '210 40% 92%',
  '--muted': '210 40% 94%',
  '--muted-foreground': '215 16% 47%',
  '--border': '214 32% 91%',
  '--input': '214 32% 85%',
  '--destructive': '0 84% 60%',
  '--radius': '0.875rem',
} as React.CSSProperties

// ─── Types ──────────────────────────────────────────────────────────
interface ChatMessage {
  id: string
  role: 'user' | 'agent'
  text: string
  ticketCreated?: boolean
  ticketId?: string
  suggestedQuestions?: string[]
  timestamp: number
}

interface EmailFormData {
  name: string
  email: string
  subject: string
  message: string
}

interface EmailResult {
  emailSent: boolean
  emailSummary: string
  ticketCreated: boolean
  ticketId: string
  status: string
}

interface VoiceTranscript {
  role: 'user' | 'agent'
  text: string
}

interface FAQItem {
  question: string
  answer: string
}

// ─── FAQ Data ───────────────────────────────────────────────────────
const FAQ_DATA: Record<string, FAQItem[]> = {
  'Product & Features': [
    {
      question: 'What is Lyzr.ai and what can it do?',
      answer: 'Lyzr.ai is an enterprise AI agent platform that enables organizations to build, deploy, and manage autonomous AI agents. These agents can handle complex workflows including customer support, data analysis, content generation, and process automation -- all with minimal code and full enterprise-grade security.',
    },
    {
      question: 'What types of AI agents can I build with Lyzr?',
      answer: 'You can build a wide range of agents including chat agents for conversational AI, voice agents for phone-based interactions, RAG agents for knowledge-base-powered Q&A, workflow agents that chain multiple steps together, and custom agents with tool integrations for platforms like HubSpot, Gmail, Slack, and more.',
    },
    {
      question: 'Does Lyzr support multi-agent workflows?',
      answer: 'Yes. Lyzr supports multi-agent orchestration where multiple specialized agents collaborate on complex tasks. You can define manager-worker hierarchies, parallel execution pipelines, and conditional routing between agents to handle sophisticated business processes.',
    },
    {
      question: 'What LLM models does Lyzr support?',
      answer: 'Lyzr supports a broad range of LLMs including OpenAI GPT-4o, Claude (Anthropic), Gemini (Google), Mistral, and open-source models. You can configure different models per agent and switch between providers without changing your application code.',
    },
  ],
  'Technical Help': [
    {
      question: 'How do I integrate Lyzr agents into my application?',
      answer: 'Lyzr provides REST APIs and SDKs (Python, JavaScript) for integration. You can embed chat widgets directly into your website, connect voice agents to phone systems via SIP, or call agent endpoints from your backend. The platform also supports webhook callbacks for async workflows.',
    },
    {
      question: 'How does the RAG knowledge base work?',
      answer: 'The RAG (Retrieval-Augmented Generation) system lets you upload documents (PDF, DOCX, TXT, CSV) that are automatically chunked, embedded, and indexed. When users ask questions, the system retrieves relevant document sections and provides them as context to the LLM, ensuring accurate, grounded responses based on your proprietary data.',
    },
    {
      question: 'What security measures does Lyzr implement?',
      answer: 'Lyzr employs enterprise-grade security including SOC 2 Type II compliance, end-to-end encryption for data in transit and at rest, role-based access control (RBAC), audit logging, data isolation between tenants, and the option to deploy in your own cloud environment (VPC) for maximum control.',
    },
  ],
  'Account & Billing': [
    {
      question: 'What pricing plans are available?',
      answer: 'Lyzr offers a free tier for exploration with limited API calls, a Pro plan for growing teams with higher limits and priority support, and an Enterprise plan with custom pricing, dedicated infrastructure, SLA guarantees, and white-glove onboarding. Visit lyzr.ai/pricing for current details.',
    },
    {
      question: 'How do I manage my API keys and usage?',
      answer: 'API keys and usage metrics are available in the Lyzr Studio dashboard under Settings > API Keys. You can create multiple keys with different permission scopes, set rate limits, monitor usage in real-time, and configure alerts when approaching plan thresholds.',
    },
    {
      question: 'Can I upgrade or downgrade my plan?',
      answer: 'Yes, you can change your plan at any time from your account settings. Upgrades take effect immediately with prorated billing, while downgrades apply at the end of your current billing cycle. Your data and configurations are preserved across plan changes.',
    },
  ],
  General: [
    {
      question: 'Where can I find documentation and tutorials?',
      answer: 'Comprehensive documentation is available at docs.lyzr.ai, covering quickstarts, API references, SDK guides, and best practices. You can also find video tutorials on our YouTube channel and example projects on GitHub at github.com/LyzrCore.',
    },
    {
      question: 'How do I contact human support?',
      answer: 'You can reach our support team through this AI-powered support hub (chat, email, or voice), or email support@lyzr.ai directly. Enterprise customers have access to a dedicated support channel with guaranteed response times defined in their SLA.',
    },
    {
      question: 'Is Lyzr suitable for regulated industries?',
      answer: 'Yes. Lyzr is designed for enterprises in regulated sectors including healthcare (HIPAA-compatible), finance (SOC 2), and government. The platform supports data residency requirements, audit trails, PII redaction, and can be deployed on-premises or in your private cloud for full compliance control.',
    },
  ],
}

// ─── Sample Data ────────────────────────────────────────────────────
const SAMPLE_CHAT_MESSAGES: ChatMessage[] = [
  {
    id: 'sample-1',
    role: 'user',
    text: 'How do I set up a RAG knowledge base for my support agent?',
    timestamp: Date.now() - 120000,
  },
  {
    id: 'sample-2',
    role: 'agent',
    text: 'To set up a RAG knowledge base, navigate to your agent settings in Lyzr Studio and click "Knowledge Base." You can upload PDF, DOCX, TXT, or CSV files. The system will automatically process, chunk, and index your documents. Once training completes, your agent will use this knowledge to answer questions with accurate, grounded responses.\n\nHere are the key steps:\n1. Go to Studio > Agents > Your Agent > Knowledge Base\n2. Click "Upload Documents" and select your files\n3. Wait for processing to complete (usually 1-3 minutes)\n4. Test your agent with questions related to the uploaded content',
    ticketCreated: false,
    ticketId: '',
    suggestedQuestions: [
      'What file formats are supported?',
      'How often should I update the knowledge base?',
      'Can I use multiple knowledge bases per agent?',
    ],
    timestamp: Date.now() - 110000,
  },
  {
    id: 'sample-3',
    role: 'user',
    text: 'What file formats are supported?',
    timestamp: Date.now() - 60000,
  },
  {
    id: 'sample-4',
    role: 'agent',
    text: 'Lyzr currently supports the following file formats for knowledge base uploads:\n\n- **PDF** -- Technical docs, manuals, whitepapers\n- **DOCX** -- Word documents, reports\n- **TXT** -- Plain text files, logs\n- **CSV** -- Structured data, spreadsheets\n\nMaximum file size is 50MB per document. You can upload multiple files at once, and the system handles deduplication automatically.',
    ticketCreated: false,
    ticketId: '',
    suggestedQuestions: [
      'Is there a limit on total knowledge base size?',
      'How do I delete outdated documents?',
    ],
    timestamp: Date.now() - 50000,
  },
]

const SAMPLE_EMAIL_RESULT: EmailResult = {
  emailSent: true,
  emailSummary: 'Sent a detailed response explaining how to configure webhook callbacks for async agent workflows, including code examples for Node.js and Python, and links to relevant documentation sections.',
  ticketCreated: true,
  ticketId: 'HUB-2847',
  status: 'resolved',
}

// ─── Markdown Renderer ─────────────────────────────────────────────
function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) =>
    i % 2 === 1 ? (
      <strong key={i} className="font-semibold">
        {part}
      </strong>
    ) : (
      part
    )
  )
}

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-1.5">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### '))
          return (
            <h4 key={i} className="font-semibold text-sm mt-3 mb-1">
              {line.slice(4)}
            </h4>
          )
        if (line.startsWith('## '))
          return (
            <h3 key={i} className="font-semibold text-base mt-3 mb-1">
              {line.slice(3)}
            </h3>
          )
        if (line.startsWith('# '))
          return (
            <h2 key={i} className="font-bold text-lg mt-4 mb-2">
              {line.slice(2)}
            </h2>
          )
        if (line.startsWith('- ') || line.startsWith('* '))
          return (
            <li key={i} className="ml-4 list-disc text-sm">
              {formatInline(line.slice(2))}
            </li>
          )
        if (/^\d+\.\s/.test(line))
          return (
            <li key={i} className="ml-4 list-decimal text-sm">
              {formatInline(line.replace(/^\d+\.\s/, ''))}
            </li>
          )
        if (!line.trim()) return <div key={i} className="h-1" />
        return (
          <p key={i} className="text-sm leading-relaxed">
            {formatInline(line)}
          </p>
        )
      })}
    </div>
  )
}

// ─── ErrorBoundary ──────────────────────────────────────────────────
class PageErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
            <p className="text-muted-foreground mb-4 text-sm">{this.state.error}</p>
            <button
              onClick={() => this.setState({ hasError: false, error: '' })}
              className="px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm"
            >
              Try again
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

// ─── Ticket Banner ──────────────────────────────────────────────────
function TicketBanner({ ticketId, onDismiss }: { ticketId: string; onDismiss: () => void }) {
  return (
    <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 flex items-start gap-3">
      <CheckCircle2 className="h-5 w-5 text-emerald-600 mt-0.5 flex-shrink-0" />
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-emerald-900">Support Ticket Created</p>
        <p className="text-sm text-emerald-700 mt-0.5">
          Ticket <Badge variant="outline" className="font-mono text-xs mx-1">{ticketId}</Badge> has been created. A team member will follow up within 24 hours.
        </p>
      </div>
      <button onClick={onDismiss} className="text-emerald-500 hover:text-emerald-700 transition-colors flex-shrink-0">
        <X className="h-4 w-4" />
      </button>
    </div>
  )
}

// ─── Navbar ─────────────────────────────────────────────────────────
function Navbar() {
  return (
    <nav className="sticky top-0 z-50 bg-white/80 backdrop-blur-lg border-b border-border">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
              <span className="text-primary-foreground font-bold text-sm">L</span>
            </div>
            <span className="font-bold text-lg text-foreground tracking-tight">Lyzr.ai</span>
          </div>
          <div className="hidden sm:flex items-center gap-8">
            <a href="#" className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors">Home</a>
            <a href="#" className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors">Docs</a>
            <a href="#" className="text-sm font-semibold text-foreground border-b-2 border-primary pb-0.5">Support</a>
          </div>
        </div>
      </div>
    </nav>
  )
}

// ─── Hero Section ───────────────────────────────────────────────────
function HeroSection() {
  return (
    <section className="relative overflow-hidden py-20 px-4 sm:px-6 lg:px-8">
      <div className="absolute inset-0 bg-gradient-to-br from-slate-50 via-blue-50/30 to-indigo-50/20" />
      <div className="absolute inset-0 opacity-[0.03]" style={{ backgroundImage: 'radial-gradient(circle at 1px 1px, currentColor 1px, transparent 0)', backgroundSize: '32px 32px' }} />
      <div className="relative max-w-4xl mx-auto text-center">
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-primary/5 border border-primary/10 mb-6">
          <Headphones className="h-3.5 w-3.5 text-primary" />
          <span className="text-xs font-medium text-primary">24/7 AI-Powered Support</span>
        </div>
        <h1 className="text-4xl sm:text-5xl font-bold text-foreground tracking-tight mb-4">
          How can we help you?
        </h1>
        <p className="text-lg text-muted-foreground max-w-2xl mx-auto leading-relaxed">
          Get instant answers through chat, email, or voice. Our AI support agents are trained on Lyzr documentation and ready to assist you around the clock.
        </p>
      </div>
    </section>
  )
}

// ─── Channel Card ───────────────────────────────────────────────────
function ChannelCard({
  icon,
  title,
  description,
  buttonText,
  onClick,
  active,
}: {
  icon: React.ReactNode
  title: string
  description: string
  buttonText: string
  onClick: () => void
  active?: boolean
}) {
  return (
    <Card className={cn('relative overflow-hidden transition-all duration-300 hover:shadow-lg hover:-translate-y-1 group border', active ? 'ring-2 ring-primary shadow-lg' : 'border-border')}>
      <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-primary/60 via-primary to-primary/60 opacity-0 group-hover:opacity-100 transition-opacity" />
      <CardHeader className="pb-3">
        <div className="w-12 h-12 rounded-xl bg-primary/5 border border-primary/10 flex items-center justify-center mb-3 group-hover:bg-primary/10 transition-colors">
          {icon}
        </div>
        <CardTitle className="text-lg">{title}</CardTitle>
        <CardDescription className="text-sm">{description}</CardDescription>
      </CardHeader>
      <CardFooter className="pt-0">
        <Button onClick={onClick} className="w-full group/btn" variant={active ? 'default' : 'outline'}>
          {buttonText}
          <ArrowRight className="ml-2 h-4 w-4 group-hover/btn:translate-x-0.5 transition-transform" />
        </Button>
      </CardFooter>
    </Card>
  )
}

// ─── Email Form Section ─────────────────────────────────────────────
function EmailFormSection({
  sampleMode,
  onActiveAgent,
}: {
  sampleMode: boolean
  onActiveAgent: (id: string | null) => void
}) {
  const [formData, setFormData] = useState<EmailFormData>({
    name: '',
    email: '',
    subject: '',
    message: '',
  })
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<EmailResult | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [ticketDismissed, setTicketDismissed] = useState(false)
  const [validationErrors, setValidationErrors] = useState<Partial<Record<keyof EmailFormData, string>>>({})

  useEffect(() => {
    if (sampleMode) {
      setFormData({
        name: 'Sarah Chen',
        email: 'sarah.chen@techcorp.io',
        subject: 'Webhook configuration for async agent workflows',
        message: 'Hi, I am trying to set up webhook callbacks for my Lyzr agent to receive async responses. Could you provide guidance on the configuration steps and any code examples for a Node.js backend? I have already set up the agent in Studio but need help with the webhook endpoint setup.',
      })
      setResult(SAMPLE_EMAIL_RESULT)
      setTicketDismissed(false)
    } else {
      setFormData({ name: '', email: '', subject: '', message: '' })
      setResult(null)
      setError(null)
      setTicketDismissed(false)
    }
  }, [sampleMode])

  const validate = (): boolean => {
    const errors: Partial<Record<keyof EmailFormData, string>> = {}
    if (!formData.name.trim()) errors.name = 'Name is required'
    if (!formData.email.trim()) errors.email = 'Email is required'
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) errors.email = 'Invalid email address'
    if (!formData.subject.trim()) errors.subject = 'Subject is required'
    if (!formData.message.trim()) errors.message = 'Message is required'
    else if (formData.message.trim().length < 20) errors.message = 'Message must be at least 20 characters'
    setValidationErrors(errors)
    return Object.keys(errors).length === 0
  }

  const handleSubmit = async () => {
    if (!validate()) return
    setLoading(true)
    setError(null)
    setResult(null)
    setTicketDismissed(false)
    onActiveAgent(EMAIL_AGENT_ID)

    try {
      const msg = `Customer Support Email\n\nFrom: ${formData.name} <${formData.email}>\nSubject: ${formData.subject}\n\nMessage:\n${formData.message}`
      const res = await callAIAgent(msg, EMAIL_AGENT_ID)

      if (res.success) {
        const data = res?.response?.result || {}
        setResult({
          emailSent: data?.email_sent === true,
          emailSummary: typeof data?.email_summary === 'string' ? data.email_summary : '',
          ticketCreated: data?.ticket_created === true,
          ticketId: typeof data?.ticket_id === 'string' ? data.ticket_id : '',
          status: typeof data?.status === 'string' ? data.status : 'unknown',
        })
      } else {
        setError(res?.error || 'Failed to send email. Please try again.')
      }
    } catch {
      setError('Network error. Please check your connection and try again.')
    } finally {
      setLoading(false)
      onActiveAgent(null)
    }
  }

  return (
    <section className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 pb-12">
      <Card className="border-border shadow-sm">
        <CardHeader>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary/5 border border-primary/10 flex items-center justify-center">
              <HiOutlineEnvelope className="h-5 w-5 text-primary" />
            </div>
            <div>
              <CardTitle className="text-lg">Email Support</CardTitle>
              <CardDescription>Send us your question and we will respond via email</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {result?.ticketCreated && !ticketDismissed && result.ticketId && (
            <TicketBanner ticketId={result.ticketId} onDismiss={() => setTicketDismissed(true)} />
          )}

          {result && (
            <div className="bg-secondary/50 border border-border rounded-xl p-4 space-y-3">
              <div className="flex items-center gap-2">
                {result.emailSent ? (
                  <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                ) : (
                  <AlertCircle className="h-5 w-5 text-amber-500" />
                )}
                <span className="text-sm font-semibold">
                  {result.emailSent ? 'Email Response Sent' : 'Email Pending'}
                </span>
                <Badge variant={result.status === 'resolved' ? 'default' : 'secondary'} className="ml-auto text-xs">
                  {result.status}
                </Badge>
              </div>
              {result.emailSummary && (
                <div className="text-sm text-muted-foreground leading-relaxed">
                  {renderMarkdown(result.emailSummary)}
                </div>
              )}
            </div>
          )}

          {error && (
            <div className="bg-red-50 border border-red-200 rounded-xl p-4 flex items-start gap-3">
              <AlertCircle className="h-5 w-5 text-red-500 mt-0.5 flex-shrink-0" />
              <div className="flex-1">
                <p className="text-sm font-medium text-red-900">Unable to send email</p>
                <p className="text-sm text-red-700 mt-1">{error}</p>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="email-name">Name *</Label>
              <Input
                id="email-name"
                placeholder="Your full name"
                value={formData.name}
                onChange={(e) => {
                  setFormData(prev => ({ ...prev, name: e.target.value }))
                  if (validationErrors.name) setValidationErrors(prev => ({ ...prev, name: undefined }))
                }}
                className={cn(validationErrors.name && 'border-red-400')}
              />
              {validationErrors.name && <p className="text-xs text-red-500">{validationErrors.name}</p>}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="email-address">Email *</Label>
              <Input
                id="email-address"
                type="email"
                placeholder="you@company.com"
                value={formData.email}
                onChange={(e) => {
                  setFormData(prev => ({ ...prev, email: e.target.value }))
                  if (validationErrors.email) setValidationErrors(prev => ({ ...prev, email: undefined }))
                }}
                className={cn(validationErrors.email && 'border-red-400')}
              />
              {validationErrors.email && <p className="text-xs text-red-500">{validationErrors.email}</p>}
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="email-subject">Subject *</Label>
            <Input
              id="email-subject"
              placeholder="Brief description of your issue"
              value={formData.subject}
              onChange={(e) => {
                setFormData(prev => ({ ...prev, subject: e.target.value }))
                if (validationErrors.subject) setValidationErrors(prev => ({ ...prev, subject: undefined }))
              }}
              className={cn(validationErrors.subject && 'border-red-400')}
            />
            {validationErrors.subject && <p className="text-xs text-red-500">{validationErrors.subject}</p>}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="email-message">Message * (min 20 characters)</Label>
            <Textarea
              id="email-message"
              placeholder="Describe your issue in detail..."
              value={formData.message}
              onChange={(e) => {
                setFormData(prev => ({ ...prev, message: e.target.value }))
                if (validationErrors.message) setValidationErrors(prev => ({ ...prev, message: undefined }))
              }}
              rows={5}
              className={cn(validationErrors.message && 'border-red-400')}
            />
            <div className="flex items-center justify-between">
              {validationErrors.message ? (
                <p className="text-xs text-red-500">{validationErrors.message}</p>
              ) : (
                <span />
              )}
              <span className="text-xs text-muted-foreground">{formData.message.length} characters</span>
            </div>
          </div>
        </CardContent>
        <CardFooter>
          <Button
            onClick={handleSubmit}
            disabled={loading}
            className="w-full sm:w-auto"
          >
            {loading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Sending...
              </>
            ) : (
              <>
                <Send className="mr-2 h-4 w-4" />
                Submit Request
              </>
            )}
          </Button>
        </CardFooter>
      </Card>
    </section>
  )
}

// ─── Voice Support Panel ────────────────────────────────────────────
function VoiceSupportPanel({ onClose, onActiveAgent }: { onClose: () => void; onActiveAgent: (id: string | null) => void }) {
  const [status, setStatus] = useState<'connecting' | 'active' | 'ended' | 'error'>('connecting')
  const [isMuted, setIsMuted] = useState(false)
  const [callDuration, setCallDuration] = useState(0)
  const [transcripts, setTranscripts] = useState<VoiceTranscript[]>([])
  const [errorMsg, setErrorMsg] = useState('')

  const wsRef = useRef<WebSocket | null>(null)
  const audioContextRef = useRef<AudioContext | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const processorRef = useRef<ScriptProcessorNode | null>(null)
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const nextPlayTimeRef = useRef(0)
  const isMutedRef = useRef(false)
  const sampleRateRef = useRef(24000)
  const transcriptAreaRef = useRef<HTMLDivElement>(null)
  const statusRef = useRef(status)

  useEffect(() => {
    statusRef.current = status
  }, [status])

  useEffect(() => {
    isMutedRef.current = isMuted
  }, [isMuted])

  useEffect(() => {
    if (transcriptAreaRef.current) {
      transcriptAreaRef.current.scrollTop = transcriptAreaRef.current.scrollHeight
    }
  }, [transcripts])

  const cleanup = useCallback((closeWs = true) => {
    if (timerRef.current) {
      clearInterval(timerRef.current)
      timerRef.current = null
    }
    if (processorRef.current) {
      processorRef.current.disconnect()
      processorRef.current = null
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop())
      streamRef.current = null
    }
    if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
      audioContextRef.current.close().catch(() => {})
      audioContextRef.current = null
    }
    if (closeWs && wsRef.current) {
      if (wsRef.current.readyState === WebSocket.OPEN || wsRef.current.readyState === WebSocket.CONNECTING) {
        wsRef.current.close()
      }
      wsRef.current = null
    }
  }, [])

  const startCall = useCallback(async () => {
    try {
      setStatus('connecting')
      onActiveAgent(VOICE_AGENT_ID)

      const res = await fetch('https://voice-sip.studio.lyzr.ai/session/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ agentId: VOICE_AGENT_ID }),
      })

      if (!res.ok) {
        throw new Error(`Session start failed: ${res.status}`)
      }

      const data = await res.json()
      const wsUrl = data?.wsUrl
      const sampleRate = data?.audioConfig?.sampleRate || 24000
      sampleRateRef.current = sampleRate

      if (!wsUrl) {
        throw new Error('No WebSocket URL received')
      }

      const ac = new AudioContext({ sampleRate })
      audioContextRef.current = ac

      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          sampleRate: { ideal: sampleRate },
          channelCount: 1,
          echoCancellation: true,
          noiseSuppression: true,
        },
      })
      streamRef.current = stream

      const source = ac.createMediaStreamSource(stream)
      const processor = ac.createScriptProcessor(4096, 1, 1)
      processorRef.current = processor

      const silentGain = ac.createGain()
      silentGain.gain.value = 0
      silentGain.connect(ac.destination)
      source.connect(processor)
      processor.connect(silentGain)

      const ws = new WebSocket(wsUrl)
      wsRef.current = ws

      ws.onopen = () => {
        setStatus('active')
        nextPlayTimeRef.current = 0

        timerRef.current = setInterval(() => {
          setCallDuration(prev => prev + 1)
        }, 1000)

        processor.onaudioprocess = (e) => {
          if (isMutedRef.current || ws.readyState !== WebSocket.OPEN) return
          const inputData = e.inputBuffer.getChannelData(0)
          const pcm16 = new Int16Array(inputData.length)
          for (let i = 0; i < inputData.length; i++) {
            const s = Math.max(-1, Math.min(1, inputData[i]))
            pcm16[i] = s < 0 ? s * 0x8000 : s * 0x7fff
          }
          const uint8 = new Uint8Array(pcm16.buffer)
          let binary = ''
          for (let i = 0; i < uint8.length; i++) {
            binary += String.fromCharCode(uint8[i])
          }
          const base64 = btoa(binary)
          ws.send(JSON.stringify({ type: 'audio', audio: base64, sampleRate }))
        }
      }

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data)

          if (msg.type === 'audio' && msg.audio && audioContextRef.current) {
            const raw = atob(msg.audio)
            const bytes = new Uint8Array(raw.length)
            for (let i = 0; i < raw.length; i++) {
              bytes[i] = raw.charCodeAt(i)
            }
            const pcm16 = new Int16Array(bytes.buffer)
            const float32 = new Float32Array(pcm16.length)
            for (let i = 0; i < pcm16.length; i++) {
              float32[i] = pcm16[i] / 32768
            }
            const curAc = audioContextRef.current
            if (!curAc || curAc.state === 'closed') return
            const audioBuffer = curAc.createBuffer(1, float32.length, sampleRateRef.current)
            audioBuffer.getChannelData(0).set(float32)
            const sourceNode = curAc.createBufferSource()
            sourceNode.buffer = audioBuffer
            sourceNode.connect(curAc.destination)

            const now = curAc.currentTime
            const startTime = Math.max(now, nextPlayTimeRef.current)
            sourceNode.start(startTime)
            nextPlayTimeRef.current = startTime + audioBuffer.duration
          } else if (msg.type === 'transcript') {
            const role = msg.role === 'user' ? 'user' as const : 'agent' as const
            const text = typeof msg.text === 'string' ? msg.text : typeof msg.transcript === 'string' ? msg.transcript : ''
            if (text) {
              setTranscripts(prev => [...prev, { role, text }])
            }
          } else if (msg.type === 'clear') {
            nextPlayTimeRef.current = 0
          } else if (msg.type === 'error') {
            setErrorMsg(typeof msg.message === 'string' ? msg.message : 'Voice agent error')
          }
        } catch {
          // ignore parse errors
        }
      }

      ws.onerror = () => {
        setStatus('error')
        setErrorMsg('WebSocket connection error. Please try again.')
        onActiveAgent(null)
      }

      ws.onclose = () => {
        if (statusRef.current !== 'ended' && statusRef.current !== 'error') {
          setStatus('ended')
        }
        cleanup(false)
        onActiveAgent(null)
      }
    } catch (err) {
      setStatus('error')
      setErrorMsg(err instanceof Error ? err.message : 'Failed to start voice session')
      onActiveAgent(null)
    }
  }, [cleanup, onActiveAgent])

  const endCall = useCallback(() => {
    setStatus('ended')
    cleanup(true)
    onActiveAgent(null)
  }, [cleanup, onActiveAgent])

  useEffect(() => {
    startCall()
    return () => {
      cleanup(true)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const formatDuration = (seconds: number) => {
    const m = Math.floor(seconds / 60)
    const s = seconds % 60
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4">
      <Card className="w-full max-w-lg shadow-2xl border-border">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-primary/5 border border-primary/10 flex items-center justify-center">
                <HiOutlinePhone className="h-5 w-5 text-primary" />
              </div>
              <div>
                <CardTitle className="text-lg">Voice Support</CardTitle>
                <CardDescription>
                  {status === 'connecting' && 'Connecting to AI agent...'}
                  {status === 'active' && 'Call in progress'}
                  {status === 'ended' && 'Call ended'}
                  {status === 'error' && 'Connection failed'}
                </CardDescription>
              </div>
            </div>
            <Button variant="ghost" size="icon" onClick={() => { endCall(); onClose(); }}>
              <X className="h-5 w-5" />
            </Button>
          </div>
        </CardHeader>
        <Separator />
        <CardContent className="pt-6 space-y-4">
          <div className="flex flex-col items-center gap-4">
            {status === 'connecting' && (
              <div className="flex flex-col items-center gap-3">
                <div className="w-20 h-20 rounded-full bg-primary/5 border-2 border-primary/20 flex items-center justify-center">
                  <Loader2 className="h-8 w-8 text-primary animate-spin" />
                </div>
                <p className="text-sm text-muted-foreground">Initializing microphone and connecting...</p>
              </div>
            )}

            {status === 'active' && (
              <div className="flex flex-col items-center gap-3 w-full">
                <div className="w-20 h-20 rounded-full bg-emerald-50 border-2 border-emerald-200 flex items-center justify-center relative">
                  <Phone className="h-8 w-8 text-emerald-600" />
                  <span className="absolute -top-1 -right-1 w-4 h-4 bg-emerald-500 rounded-full animate-pulse" />
                </div>
                <div className="text-center">
                  <p className="text-2xl font-mono font-semibold text-foreground">{formatDuration(callDuration)}</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    {isMuted ? 'Microphone muted' : 'Listening...'}
                  </p>
                </div>
                <WaveformAnimation isMuted={isMuted} />
              </div>
            )}

            {status === 'ended' && (
              <div className="flex flex-col items-center gap-3">
                <div className="w-20 h-20 rounded-full bg-muted flex items-center justify-center">
                  <PhoneOff className="h-8 w-8 text-muted-foreground" />
                </div>
                <p className="text-sm text-muted-foreground">Call duration: {formatDuration(callDuration)}</p>
              </div>
            )}

            {status === 'error' && (
              <div className="flex flex-col items-center gap-3">
                <div className="w-20 h-20 rounded-full bg-red-50 border-2 border-red-200 flex items-center justify-center">
                  <AlertCircle className="h-8 w-8 text-red-500" />
                </div>
                <p className="text-sm text-red-600 text-center">{errorMsg || 'Unable to connect. Please try another channel.'}</p>
                <Button variant="outline" onClick={() => { setCallDuration(0); setTranscripts([]); setErrorMsg(''); startCall(); }}>
                  Retry Connection
                </Button>
              </div>
            )}
          </div>

          {transcripts.length > 0 && (
            <div className="border border-border rounded-xl overflow-hidden">
              <div className="bg-muted/50 px-4 py-2 border-b border-border">
                <p className="text-xs font-medium text-muted-foreground">Live Transcript</p>
              </div>
              <div ref={transcriptAreaRef} className="max-h-48 overflow-y-auto p-4 space-y-3">
                {transcripts.map((t, i) => (
                  <div key={i} className={cn('flex gap-2', t.role === 'user' ? 'justify-end' : 'justify-start')}>
                    {t.role === 'agent' && (
                      <Avatar className="h-6 w-6 flex-shrink-0">
                        <AvatarFallback className="text-[10px] bg-primary text-primary-foreground">AI</AvatarFallback>
                      </Avatar>
                    )}
                    <div className={cn('rounded-lg px-3 py-2 text-sm max-w-[80%]', t.role === 'user' ? 'bg-primary text-primary-foreground' : 'bg-muted text-foreground')}>
                      {t.text}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </CardContent>
        <Separator />
        <CardFooter className="pt-4 flex justify-center gap-4">
          {status === 'active' && (
            <>
              <Button
                variant={isMuted ? 'destructive' : 'outline'}
                size="icon"
                className="h-12 w-12 rounded-full"
                onClick={() => setIsMuted(!isMuted)}
              >
                {isMuted ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
              </Button>
              <Button
                variant="destructive"
                size="icon"
                className="h-12 w-12 rounded-full"
                onClick={endCall}
              >
                <PhoneOff className="h-5 w-5" />
              </Button>
            </>
          )}
          {(status === 'ended' || status === 'error') && (
            <Button variant="outline" onClick={() => { endCall(); onClose(); }}>
              Close
            </Button>
          )}
        </CardFooter>
      </Card>
    </div>
  )
}

// ─── Waveform Animation ─────────────────────────────────────────────
function WaveformAnimation({ isMuted }: { isMuted: boolean }) {
  const [heights, setHeights] = useState<number[]>(Array(12).fill(4))

  useEffect(() => {
    if (isMuted) {
      setHeights(Array(12).fill(4))
      return
    }
    const interval = setInterval(() => {
      setHeights(Array(12).fill(0).map(() => 8 + Math.floor(Math.random() * 20)))
    }, 150)
    return () => clearInterval(interval)
  }, [isMuted])

  return (
    <div className="flex items-center gap-1 h-8">
      {heights.map((h, i) => (
        <div
          key={i}
          className={cn('w-1 rounded-full transition-all duration-150', isMuted ? 'bg-muted' : 'bg-primary/60')}
          style={{ height: `${h}px` }}
        />
      ))}
    </div>
  )
}

// ─── Chat Widget ────────────────────────────────────────────────────
function ChatWidget({ sampleMode, onActiveAgent }: { sampleMode: boolean; onActiveAgent: (id: string | null) => void }) {
  const [isOpen, setIsOpen] = useState(false)
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [sessionId] = useState(() => generateUUID())
  const [ticketDismissed, setTicketDismissed] = useState<Record<string, boolean>>({})
  const messagesEndRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (sampleMode && messages.length === 0) {
      setMessages(SAMPLE_CHAT_MESSAGES)
    } else if (!sampleMode && messages.length > 0 && messages[0]?.id?.startsWith('sample-')) {
      setMessages([])
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sampleMode])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const sendMessage = async (text: string) => {
    if (!text.trim() || loading) return

    const userMsg: ChatMessage = {
      id: generateUUID(),
      role: 'user',
      text: text.trim(),
      timestamp: Date.now(),
    }
    setMessages(prev => [...prev, userMsg])
    setInput('')
    setLoading(true)
    onActiveAgent(CHAT_AGENT_ID)

    try {
      const result = await callAIAgent(text.trim(), CHAT_AGENT_ID, { session_id: sessionId })

      if (result.success) {
        const data = result?.response?.result || {}
        const responseText =
          typeof data?.response === 'string'
            ? data.response
            : result?.response?.message || extractText(result.response) || 'I apologize, but I could not generate a response. Please try rephrasing your question.'
        const ticketCreated = data?.ticket_created === true
        const ticketId = typeof data?.ticket_id === 'string' ? data.ticket_id : ''
        const suggestions = Array.isArray(data?.suggested_questions) ? data.suggested_questions : []

        const agentMsg: ChatMessage = {
          id: generateUUID(),
          role: 'agent',
          text: responseText,
          ticketCreated,
          ticketId,
          suggestedQuestions: suggestions,
          timestamp: Date.now(),
        }
        setMessages(prev => [...prev, agentMsg])
      } else {
        const errorMsg: ChatMessage = {
          id: generateUUID(),
          role: 'agent',
          text: 'I apologize, but I encountered an error processing your request. Please try again or use our email support channel.',
          timestamp: Date.now(),
        }
        setMessages(prev => [...prev, errorMsg])
      }
    } catch {
      const errMsg: ChatMessage = {
        id: generateUUID(),
        role: 'agent',
        text: 'Connection error. Please check your network and try again.',
        timestamp: Date.now(),
      }
      setMessages(prev => [...prev, errMsg])
    } finally {
      setLoading(false)
      onActiveAgent(null)
    }
  }

  const welcomeSuggestions = [
    'How do I get started with Lyzr?',
    'What AI models do you support?',
    'How does pricing work?',
    'Can I integrate with HubSpot?',
  ]

  return (
    <>
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          className="fixed bottom-6 right-6 z-40 w-14 h-14 rounded-full bg-primary text-primary-foreground shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105 flex items-center justify-center"
          aria-label="Open chat"
        >
          <MessageCircle className="h-6 w-6" />
        </button>
      )}

      {isOpen && (
        <div className="fixed bottom-6 right-6 z-40 w-[380px] max-w-[calc(100vw-2rem)] h-[560px] max-h-[calc(100vh-4rem)] flex flex-col bg-background border border-border rounded-2xl shadow-2xl overflow-hidden">
          <div className="bg-primary text-primary-foreground px-4 py-3 flex items-center justify-between flex-shrink-0">
            <div className="flex items-center gap-3">
              <Avatar className="h-8 w-8 border border-primary-foreground/20">
                <AvatarFallback className="bg-primary-foreground/10 text-primary-foreground text-xs font-semibold">AI</AvatarFallback>
              </Avatar>
              <div>
                <p className="text-sm font-semibold">Lyzr Support</p>
                <p className="text-[10px] opacity-80">AI Agent -- Online</p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <Button variant="ghost" size="icon" className="h-8 w-8 text-primary-foreground/80 hover:text-primary-foreground hover:bg-primary-foreground/10" onClick={() => setIsOpen(false)}>
                <Minimize2 className="h-4 w-4" />
              </Button>
              <Button variant="ghost" size="icon" className="h-8 w-8 text-primary-foreground/80 hover:text-primary-foreground hover:bg-primary-foreground/10" onClick={() => setIsOpen(false)}>
                <X className="h-4 w-4" />
              </Button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {messages.length === 0 && (
              <div className="space-y-4">
                <div className="flex gap-2">
                  <Avatar className="h-7 w-7 flex-shrink-0 mt-0.5">
                    <AvatarFallback className="bg-primary text-primary-foreground text-[10px] font-semibold">AI</AvatarFallback>
                  </Avatar>
                  <div className="bg-muted rounded-xl rounded-tl-sm px-3.5 py-2.5 max-w-[85%]">
                    <p className="text-sm text-foreground leading-relaxed">
                      Welcome to Lyzr Support. I can help you with product questions, technical issues, account management, and more. How can I assist you today?
                    </p>
                  </div>
                </div>
                <div className="pl-9 flex flex-wrap gap-2">
                  {welcomeSuggestions.map((q, i) => (
                    <button
                      key={i}
                      onClick={() => sendMessage(q)}
                      className="text-xs px-3 py-1.5 rounded-full border border-border bg-background hover:bg-muted text-foreground transition-colors"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {messages.map((msg) => (
              <div key={msg.id} className="space-y-2">
                <div className={cn('flex gap-2', msg.role === 'user' ? 'justify-end' : 'justify-start')}>
                  {msg.role === 'agent' && (
                    <Avatar className="h-7 w-7 flex-shrink-0 mt-0.5">
                      <AvatarFallback className="bg-primary text-primary-foreground text-[10px] font-semibold">AI</AvatarFallback>
                    </Avatar>
                  )}
                  <div className={cn('rounded-xl px-3.5 py-2.5 max-w-[85%]', msg.role === 'user' ? 'bg-primary text-primary-foreground rounded-tr-sm' : 'bg-muted text-foreground rounded-tl-sm')}>
                    {msg.role === 'agent' ? renderMarkdown(msg.text) : <p className="text-sm">{msg.text}</p>}
                  </div>
                  {msg.role === 'user' && (
                    <Avatar className="h-7 w-7 flex-shrink-0 mt-0.5">
                      <AvatarFallback className="bg-secondary text-secondary-foreground text-[10px] font-semibold">
                        <User className="h-3.5 w-3.5" />
                      </AvatarFallback>
                    </Avatar>
                  )}
                </div>

                {msg.ticketCreated && msg.ticketId && !ticketDismissed[msg.id] && (
                  <div className="ml-9 mr-4">
                    <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-2.5 flex items-start gap-2">
                      <TicketCheck className="h-4 w-4 text-emerald-600 mt-0.5 flex-shrink-0" />
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-semibold text-emerald-900">Ticket {msg.ticketId}</p>
                        <p className="text-xs text-emerald-700">A team member will follow up within 24 hours.</p>
                      </div>
                      <button onClick={() => setTicketDismissed(prev => ({ ...prev, [msg.id]: true }))} className="text-emerald-400 hover:text-emerald-600 flex-shrink-0">
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                )}

                {msg.role === 'agent' && Array.isArray(msg.suggestedQuestions) && msg.suggestedQuestions.length > 0 && (
                  <div className="pl-9 flex flex-wrap gap-1.5">
                    {msg.suggestedQuestions.map((q, i) => (
                      <button
                        key={i}
                        onClick={() => sendMessage(q)}
                        disabled={loading}
                        className="text-xs px-2.5 py-1 rounded-full border border-border bg-background hover:bg-muted text-foreground transition-colors disabled:opacity-50"
                      >
                        {q}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}

            {loading && (
              <div className="flex gap-2">
                <Avatar className="h-7 w-7 flex-shrink-0 mt-0.5">
                  <AvatarFallback className="bg-primary text-primary-foreground text-[10px] font-semibold">AI</AvatarFallback>
                </Avatar>
                <div className="bg-muted rounded-xl rounded-tl-sm px-4 py-3">
                  <div className="flex items-center gap-1.5">
                    <div className="w-2 h-2 bg-muted-foreground/40 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                    <div className="w-2 h-2 bg-muted-foreground/40 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                    <div className="w-2 h-2 bg-muted-foreground/40 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                  </div>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          <div className="border-t border-border p-3 flex-shrink-0">
            <form
              onSubmit={(e) => {
                e.preventDefault()
                sendMessage(input)
              }}
              className="flex items-center gap-2"
            >
              <Input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Type your question..."
                className="flex-1 text-sm"
                disabled={loading}
              />
              <Button type="submit" size="icon" className="h-9 w-9 flex-shrink-0" disabled={loading || !input.trim()}>
                <Send className="h-4 w-4" />
              </Button>
            </form>
          </div>
        </div>
      )}
    </>
  )
}

// ─── FAQ Section ────────────────────────────────────────────────────
function FAQSection() {
  const [searchQuery, setSearchQuery] = useState('')
  const [activeCategory, setActiveCategory] = useState('Product & Features')

  const categories = Object.keys(FAQ_DATA)

  const filteredFAQs = (category: string): FAQItem[] => {
    const items = FAQ_DATA[category] || []
    if (!searchQuery.trim()) return items
    const q = searchQuery.toLowerCase()
    return items.filter(
      (item) =>
        item.question.toLowerCase().includes(q) || item.answer.toLowerCase().includes(q)
    )
  }

  const totalMatches = searchQuery.trim()
    ? categories.reduce((sum, cat) => sum + filteredFAQs(cat).length, 0)
    : -1

  return (
    <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
      <div className="text-center mb-10">
        <h2 className="text-2xl sm:text-3xl font-bold text-foreground mb-3">Frequently Asked Questions</h2>
        <p className="text-muted-foreground">Find quick answers to common questions about Lyzr.ai</p>
      </div>

      <div className="relative max-w-lg mx-auto mb-8">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search FAQ..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="pl-10"
        />
        {searchQuery && (
          <button
            onClick={() => setSearchQuery('')}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      <Tabs value={activeCategory} onValueChange={setActiveCategory}>
        <TabsList className="flex flex-wrap justify-center mb-6 h-auto gap-1 bg-transparent p-0">
          {categories.map((cat) => {
            const count = filteredFAQs(cat).length
            return (
              <TabsTrigger
                key={cat}
                value={cat}
                className="text-xs sm:text-sm px-3 py-2 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-lg"
              >
                {cat}
                {searchQuery.trim() && (
                  <Badge variant="secondary" className="ml-1.5 text-[10px] px-1.5 py-0">
                    {count}
                  </Badge>
                )}
              </TabsTrigger>
            )
          })}
        </TabsList>

        {categories.map((cat) => {
          const items = filteredFAQs(cat)
          return (
            <TabsContent key={cat} value={cat} className="mt-0">
              {items.length > 0 ? (
                <Accordion type="single" collapsible className="space-y-2">
                  {items.map((item, i) => (
                    <AccordionItem key={i} value={`${cat}-${i}`} className="border border-border rounded-xl px-4 data-[state=open]:bg-muted/30">
                      <AccordionTrigger className="text-sm font-medium text-foreground hover:no-underline py-4">
                        {item.question}
                      </AccordionTrigger>
                      <AccordionContent className="text-sm text-muted-foreground leading-relaxed pb-4">
                        {item.answer}
                      </AccordionContent>
                    </AccordionItem>
                  ))}
                </Accordion>
              ) : (
                <Card className="border-dashed">
                  <CardContent className="py-12 text-center">
                    <Search className="h-8 w-8 text-muted-foreground/40 mx-auto mb-3" />
                    <p className="text-sm font-medium text-foreground mb-1">No results found</p>
                    <p className="text-sm text-muted-foreground mb-4">
                      No FAQs match &quot;{searchQuery}&quot; in this category.
                    </p>
                    <p className="text-sm text-muted-foreground">
                      Try our{' '}
                      <button onClick={() => setSearchQuery('')} className="text-primary underline underline-offset-2 hover:no-underline">
                        full FAQ list
                      </button>{' '}
                      or reach out via chat, email, or voice support above.
                    </p>
                  </CardContent>
                </Card>
              )}
            </TabsContent>
          )
        })}
      </Tabs>

      {searchQuery.trim() && totalMatches === 0 && (
        <Card className="mt-6 border-dashed">
          <CardContent className="py-8 text-center">
            <p className="text-sm text-muted-foreground mb-3">
              No results across any category for &quot;{searchQuery}&quot;.
            </p>
            <p className="text-sm text-muted-foreground">
              Use our support channels above to get help from our AI agents.
            </p>
          </CardContent>
        </Card>
      )}
    </section>
  )
}

// ─── Agent Status Panel ─────────────────────────────────────────────
function AgentStatusPanel({ activeAgentId }: { activeAgentId: string | null }) {
  const agents = [
    { id: CHAT_AGENT_ID, name: 'Chat Support Agent', purpose: 'Real-time conversational support via chat' },
    { id: EMAIL_AGENT_ID, name: 'Email Support Agent', purpose: 'Email-based inquiry handling and response' },
    { id: VOICE_AGENT_ID, name: 'Voice Support Agent', purpose: 'Voice conversations via WebSocket audio' },
  ]

  return (
    <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <Card className="border-border">
        <CardHeader className="pb-3">
          <div className="flex items-center gap-2">
            <Shield className="h-4 w-4 text-muted-foreground" />
            <CardTitle className="text-sm font-semibold text-muted-foreground">AI Agents Powering This Hub</CardTitle>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {agents.map((agent) => {
              const isActive = activeAgentId === agent.id
              return (
                <div key={agent.id} className={cn('flex items-start gap-3 p-3 rounded-lg border transition-colors', isActive ? 'border-primary/30 bg-primary/5' : 'border-transparent bg-muted/30')}>
                  <div className="relative mt-0.5 flex-shrink-0">
                    <div className={cn('w-2.5 h-2.5 rounded-full', isActive ? 'bg-emerald-500 animate-pulse' : 'bg-muted-foreground/30')} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-foreground truncate">{agent.name}</p>
                    <p className="text-[11px] text-muted-foreground leading-snug mt-0.5">{agent.purpose}</p>
                  </div>
                </div>
              )
            })}
          </div>
        </CardContent>
      </Card>
    </section>
  )
}

// ─── Footer ─────────────────────────────────────────────────────────
function FooterSection() {
  return (
    <footer className="border-t border-border bg-muted/30 py-8 px-4">
      <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded bg-primary flex items-center justify-center">
            <span className="text-primary-foreground font-bold text-[10px]">L</span>
          </div>
          <span className="text-sm text-muted-foreground">Lyzr.ai Customer Support Hub</span>
        </div>
        <div className="flex items-center gap-6">
          <a href="#" className="text-xs text-muted-foreground hover:text-foreground transition-colors">Privacy</a>
          <a href="#" className="text-xs text-muted-foreground hover:text-foreground transition-colors">Terms</a>
          <a href="#" className="text-xs text-muted-foreground hover:text-foreground transition-colors">Status</a>
        </div>
      </div>
    </footer>
  )
}

// ─── Main Page ──────────────────────────────────────────────────────
export default function Page() {
  const [sampleMode, setSampleMode] = useState(false)
  const [showEmailForm, setShowEmailForm] = useState(false)
  const [showVoice, setShowVoice] = useState(false)
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)

  const handleActiveAgent = useCallback((id: string | null) => {
    setActiveAgentId(id)
  }, [])

  return (
    <PageErrorBoundary>
      <div style={THEME_VARS} className="min-h-screen bg-background text-foreground font-sans">
        <Navbar />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 flex justify-end">
          <div className="flex items-center gap-2.5">
            <Label htmlFor="sample-toggle" className="text-xs text-muted-foreground cursor-pointer">
              Sample Data
            </Label>
            <Switch
              id="sample-toggle"
              checked={sampleMode}
              onCheckedChange={setSampleMode}
            />
          </div>
        </div>

        <HeroSection />

        <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 -mt-4 pb-12">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <ChannelCard
              icon={<HiOutlineChatBubbleLeftRight className="h-6 w-6 text-primary" />}
              title="Live Chat"
              description="Get instant answers from our AI support agent in real-time"
              buttonText="Start Chat"
              onClick={() => {
                const chatBtn = document.querySelector('[aria-label="Open chat"]') as HTMLButtonElement | null
                if (chatBtn) chatBtn.click()
              }}
            />
            <ChannelCard
              icon={<HiOutlineEnvelope className="h-6 w-6 text-primary" />}
              title="Email Support"
              description="Send us your question and receive a detailed response via email"
              buttonText={showEmailForm ? 'Hide Form' : 'Send Email'}
              onClick={() => setShowEmailForm(!showEmailForm)}
              active={showEmailForm}
            />
            <ChannelCard
              icon={<HiOutlinePhone className="h-6 w-6 text-primary" />}
              title="Voice Support"
              description="Talk directly with our AI voice agent for hands-free help"
              buttonText="Call Support"
              onClick={() => setShowVoice(true)}
            />
          </div>
        </section>

        {showEmailForm && (
          <EmailFormSection sampleMode={sampleMode} onActiveAgent={handleActiveAgent} />
        )}

        <Separator className="max-w-5xl mx-auto" />

        <FAQSection />

        <AgentStatusPanel activeAgentId={activeAgentId} />

        <FooterSection />

        <ChatWidget sampleMode={sampleMode} onActiveAgent={handleActiveAgent} />

        {showVoice && (
          <VoiceSupportPanel onClose={() => setShowVoice(false)} onActiveAgent={handleActiveAgent} />
        )}
      </div>
    </PageErrorBoundary>
  )
}
