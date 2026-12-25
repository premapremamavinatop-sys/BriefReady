import { MessageCircle, Copy, RefreshCw, Check } from 'lucide-react';
import { useState } from 'react';

const TONES = ['Professional', 'Friendly', 'Formal'];
const FORMATS = ['Email', 'Slack', 'WhatsApp'];

const buildLocalMessage = ({ projectTitle, projectType, questions = [], tone, format }) => {
  const label = projectTitle || projectType || 'your project';
  const qLines =
    questions.length > 0
      ? questions.map((q, i) => `${i + 1}. ${q.question || q}`).join('\n')
      : '1. Could you share your target launch date, budget range, and preferred design references?';

  const greeting =
    tone === 'Formal' ? 'Dear Client,' : tone === 'Friendly' ? 'Hi there!' : 'Hello,';
  const closing =
    tone === 'Formal'
      ? 'Sincerely,\nProject Team'
      : tone === 'Friendly'
        ? 'Thanks so much!\nLooking forward to your reply.'
        : 'Thank you,\nProject Team';

  if (format === 'Slack') {
    const intro =
      tone === 'Friendly'
        ? `${greeting} Quick questions on *${label}* before we kick off:`
        : `${greeting} Before starting *${label}*, could you help clarify a few details?`;
    return {
      subject: '',
      body: `${intro}\n\n${qLines}\n\nOnce confirmed, we'll lock in the scope and timeline.`,
    };
  }

  if (format === 'WhatsApp') {
    return {
      subject: '',
      body: `${greeting} Thanks for sharing your ${label} details.\nBefore we begin, could you confirm these points?\n\n${qLines}\n\nReply whenever you can so we can finalize the brief!`,
    };
  }

  return {
    subject: `Clarification Questions — ${label}`,
    body: `${greeting}

Thank you for sharing your project requirements for ${label}.

Before starting development, I would like to clarify a few details to ensure we understand your expectations accurately:

${qLines}

Once these details are confirmed, we can prepare the finalized project scope and timeline.

${closing}`,
  };
};

const ClientMessage = ({
  projectTitle,
  projectType,
  questions = [],
  onGenerateMessage,
  onSaveMessage,
}) => {
  const [tone, setTone] = useState('Professional');
  const [format, setFormat] = useState('Email');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [showMessage, setShowMessage] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [copiedKey, setCopiedKey] = useState(null);

  const copyToClipboard = async (text, key) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1800);
  };

  const handleGenerate = async (selectedTone = tone, selectedFormat = format) => {
    setIsGenerating(true);
    try {
      if (onGenerateMessage) {
        const res = await onGenerateMessage({ tone: selectedTone, format: selectedFormat, questions });
        if (res) {
          setSubject(res.subject || '');
          setMessage(res.body || res.message || '');
          setShowMessage(true);
          return;
        }
      }
      const local = buildLocalMessage({
        projectTitle,
        projectType,
        questions,
        tone: selectedTone,
        format: selectedFormat,
      });
      setSubject(local.subject);
      setMessage(local.body);
      setShowMessage(true);
    } catch {
      const local = buildLocalMessage({
        projectTitle,
        projectType,
        questions,
        tone: selectedTone,
        format: selectedFormat,
      });
      setSubject(local.subject);
      setMessage(local.body);
      setShowMessage(true);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleCopyFull = () => {
    const full = format === 'Email' && subject ? `Subject: ${subject}\n\n${message}` : message;
    copyToClipboard(full, 'full');
    onSaveMessage?.({ tone, format, subject, body: message });
  };

  return (
    <section className="pt-6 border-t border-gray-200" aria-labelledby="message-title">
      <h2 id="message-title" className="flex items-center gap-2 text-xl font-semibold text-navy mb-4">
        <MessageCircle className="w-5 h-5 text-navy shrink-0" />
        <span>Generate Client Clarification Message</span>
      </h2>

      {/* Tone & Format Controls */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
        <div>
          <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">
            Tone
          </label>
          <div className="flex gap-1.5">
            {TONES.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTone(t)}
                className={`flex-1 py-1.5 px-2 text-xs font-medium rounded-md border transition-colors ${
                  tone === t
                    ? 'bg-navy text-white border-navy'
                    : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">
            Format
          </label>
          <div className="flex gap-1.5">
            {FORMATS.map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFormat(f)}
                className={`flex-1 py-1.5 px-2 text-xs font-medium rounded-md border transition-colors ${
                  format === f
                    ? 'bg-teal-600 text-white border-teal-600'
                    : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
                }`}
              >
                {f}
              </button>
            ))}
          </div>
        </div>
      </div>

      <button
        type="button"
        onClick={() => handleGenerate(tone, format)}
        disabled={isGenerating}
        className="w-full inline-flex items-center justify-center gap-2 bg-navy text-white rounded-md py-2.5 px-4 text-sm font-medium hover:bg-teal-600 transition-colors disabled:opacity-50"
      >
        <RefreshCw className={`w-4 h-4 ${isGenerating ? 'animate-spin' : ''}`} />
        {isGenerating
          ? 'Generating Message...'
          : showMessage
            ? `Regenerate ${tone} ${format} Message`
            : `Generate ${tone} ${format} Message`}
      </button>

      {showMessage && (
        <div className="mt-4 bg-white rounded-lg p-5 border border-gray-200 space-y-3">
          {format === 'Email' && (
            <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase mb-1">Subject</label>
              <input
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-gray-500 uppercase mb-1">
              Editable Message ({tone} • {format})
            </label>
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              rows={9}
              className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md resize-y leading-relaxed"
            />
          </div>

          {/* Individual question copy chips */}
          {questions.length > 0 && (
            <div className="pt-2 border-t border-gray-100">
              <p className="text-xs font-semibold text-gray-500 mb-2">Copy Individual Questions</p>
              <div className="space-y-1.5">
                {questions.map((q, idx) => {
                  const key = `mq-${idx}`;
                  return (
                    <div key={idx} className="flex items-center justify-between gap-2 text-xs bg-gray-50 rounded px-2.5 py-1.5 border border-gray-200">
                      <span className="text-gray-700 truncate">{idx + 1}. {q.question || q}</span>
                      <button
                        type="button"
                        onClick={() => copyToClipboard(q.question || q, key)}
                        className="shrink-0 inline-flex items-center gap-1 text-navy hover:text-teal-600 font-medium"
                      >
                        {copiedKey === key ? <Check className="w-3.5 h-3.5 text-green-600" /> : <Copy className="w-3.5 h-3.5" />}
                        {copiedKey === key ? 'Copied' : 'Copy'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <div className="flex flex-wrap gap-2 pt-2">
            <button
              type="button"
              onClick={handleCopyFull}
              className="flex-1 inline-flex items-center justify-center gap-2 bg-teal-600 text-white rounded-md py-2 px-3 text-sm font-medium hover:bg-teal-700 transition-colors"
            >
              {copiedKey === 'full' ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              {copiedKey === 'full' ? 'Copied Complete Message!' : 'Copy Complete Message'}
            </button>
            <button
              type="button"
              onClick={() => handleGenerate(tone, format)}
              disabled={isGenerating}
              className="px-4 bg-gray-200 text-gray-700 rounded-md py-2 text-sm font-medium hover:bg-gray-300 transition-colors disabled:opacity-50"
            >
              Regenerate
            </button>
            <button
              type="button"
              onClick={() => setShowMessage(false)}
              className="px-4 bg-white border border-gray-300 text-gray-600 rounded-md py-2 text-sm font-medium hover:bg-gray-50 transition-colors"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </section>
  );
};

export default ClientMessage;
