import React, { useState } from 'react';
import { Mic, MicOff, Send, Volume2, CheckCircle2, AlertTriangle, Loader2 } from 'lucide-react';
import { apiRequest } from '../services/api';
import { useAuth } from '../context/AuthContext';

const TAMIL_EXAMPLES = [
  'இன்று எத்தனை ஆர்டர்கள் உள்ளன?',
  'சணல் பை கையிருப்பு எவ்வளவு உள்ளது?',
  'இன்றைய வருகைப் பதிவைக் காட்டு.',
  'நிலுவை ஊதியம் எவ்வளவு உள்ளது?',
  'புதிய ஆர்டர் சேர்க்கவும்.',
  'உற்பத்தி நிலை என்ன?',
];

const ENGLISH_EXAMPLES = [
  "Show today's orders.",
  'Check available stock.',
  'Show artisan attendance.',
  'Show pending payments.',
  'What is the production status?',
];

const PRODUCT_NAME_TA = {
  'Jute Shopping Bag': 'சணல் ஷாப்பிங் பை',
  'Cotton Tote Bag': 'பருத்தி டோட் பை',
  'Printed Hand Bag': 'அச்சிடப்பட்ட கைப்பை',
  'Embroidered Bag': 'எம்பிராய்டரி பை',
  'Small Gift Bag': 'சிறிய பரிசுப் பை',
  'Woven Sling Bag': 'நெய்த ஸ்லிங் பை',
};

export default function VoiceAssistantPage() {
  const { user } = useAuth();
  const [language, setLanguage] = useState(user?.preferredLanguage || 'ta-IN');
  const [input, setInput] = useState('');
  const [listening, setListening] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState('');
  const [history, setHistory] = useState([]);
  const [pendingAction, setPendingAction] = useState(null);

  const isTamil = language === 'ta-IN';

  const speak = (text, lang) => {
    if (!('speechSynthesis' in window) || !text) return;
    window.speechSynthesis.cancel();
    const targetLang = lang || language;
    const u = new SpeechSynthesisUtterance(text);
    u.lang = targetLang;
    const voices = window.speechSynthesis.getVoices();
    const matchedVoice =
      voices.find((v) => v.lang.toLowerCase().startsWith(targetLang.toLowerCase().slice(0, 2))) ||
      voices.find((v) => v.lang.toLowerCase().includes('in'));
    if (matchedVoice) u.voice = matchedVoice;
    u.rate = 0.95;
    window.speechSynthesis.speak(u);
  };

  const runCommand = async (cmdText, overrideLang) => {
    if (!cmdText.trim()) return;
    const activeLang = overrideLang || language;
    setError('');
    setProcessing(true);
    setPendingAction(null);
    try {
      const res = await apiRequest('/voice/command', {
        method: 'POST',
        body: JSON.stringify({ text: cmdText, language: activeLang }),
      });
      setHistory((prev) => [
        { id: Date.now(), query: cmdText, response: res, timestamp: new Date().toLocaleTimeString() },
        ...prev,
      ]);
      if (res.requiresConfirmation && res.pendingAction) {
        setPendingAction(res.pendingAction);
      }
      speak(res.spokenText, res.replyLanguage || activeLang);
    } catch (err) {
      setError(
        err.message ||
          (activeLang === 'ta-IN' ? 'குரல் கட்டளையை இயக்க முடியவில்லை' : 'Voice command failed')
      );
    } finally {
      setProcessing(false);
    }
  };

  const confirmAction = async () => {
    if (!pendingAction) return;
    setProcessing(true);
    setError('');
    try {
      const res = await apiRequest('/voice/confirm', {
        method: 'POST',
        body: JSON.stringify({ ...pendingAction, language }),
      });
      setPendingAction(null);
      setHistory((prev) => [
        {
          id: Date.now(),
          query: isTamil ? 'உறுதிப்படுத்தப்பட்ட புதிய ஆர்டர்' : 'Confirmed Order Creation',
          response: res,
          timestamp: new Date().toLocaleTimeString(),
        },
        ...prev,
      ]);
      speak(res.spokenText, res.replyLanguage || language);
    } catch (err) {
      setError(err.message);
    } finally {
      setProcessing(false);
    }
  };

  const handleMic = () => {
    setError('');
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setError(
        isTamil
          ? 'இந்த உலாவியில் குரல் பதிவு ஆதரிக்கப்படவில்லை. கீழே உள்ள கட்டளைகளைத் தட்டச்சு செய்யவும் அல்லது அழுத்தவும்.'
          : 'Web Speech API is not supported in this browser. Please type or click a command below.'
      );
      return;
    }
    const recognition = new SpeechRecognition();
    recognition.lang = language;
    recognition.onstart = () => setListening(true);
    recognition.onresult = (e) => {
      const transcript = e.results[0][0].transcript;
      setInput(transcript);
      runCommand(transcript);
    };
    recognition.onerror = (e) => {
      setListening(false);
      setError(
        isTamil
          ? `மைக்ரோஃபோன் பிழை (${e.error}). கீழே உள்ள உரைப் பெட்டி அல்லது மாதிரி கட்டளைகளைப் பயன்படுத்தவும்.`
          : `Microphone error (${e.error}). Please use the text box or command buttons.`
      );
    };
    recognition.onend = () => setListening(false);
    recognition.start();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-editorial text-2xl font-bold text-[#111827]">
            {isTamil ? 'தமிழ் & ஆங்கிலம் குரல் உதவியாளர்' : 'Tamil & English Voice ERP Assistant'}
          </h1>
          <p className="text-sm text-[#6B7280]">
            {isTamil
              ? 'தமிழ் மற்றும் ஆங்கிலத்தில் குரல் மூலம் ஆர்டர்கள், கையிருப்பு, வருகை மற்றும் ஊதிய விவரங்களை அறியலாம்'
              : 'Hands-free voice interaction in Tamil and English with role access & action confirmation'}
          </p>
        </div>

        <div className="flex rounded-xl border border-[#E5E7EB] bg-[#F3F4F6] p-1">
          <button
            type="button"
            onClick={() => setLanguage('ta-IN')}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
              isTamil ? 'bg-[#0F766E] text-white shadow-xs' : 'text-[#4B5563]'
            }`}
          >
            தமிழ்
          </button>
          <button
            type="button"
            onClick={() => setLanguage('en-IN')}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
              !isTamil ? 'bg-[#0F766E] text-white shadow-xs' : 'text-[#4B5563]'
            }`}
          >
            English
          </button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="earthy-card space-y-4 p-5 lg:col-span-2">
          <div className="flex flex-col items-center rounded-2xl border border-[#E5E7EB] bg-[#F9FAFB] p-6">
            <button
              type="button"
              onClick={handleMic}
              disabled={listening || processing}
              className={`flex h-20 w-20 items-center justify-center rounded-full shadow-lg transition ${
                listening ? 'animate-pulse bg-[#DC2626] text-white' : 'bg-[#0F766E] text-white hover:bg-[#0D625B]'
              }`}
            >
              {listening ? <MicOff className="h-8 w-8" /> : <Mic className="h-8 w-8" />}
            </button>
            <p className="mt-3 text-sm font-semibold text-[#111827]">
              {listening
                ? isTamil
                  ? 'தமிழில் கேட்கிறது...'
                  : 'Listening in English...'
                : processing
                ? isTamil
                  ? 'கட்டளை செயல்படுத்தப்படுகிறது...'
                  : 'Processing voice command...'
                : isTamil
                ? 'பேச மைக்ரோஃபோனை அழுத்தவும்'
                : 'Tap Microphone to Speak'}
            </p>
            <p className="mt-1 text-xs text-[#6B7280]">
              {isTamil
                ? 'எடுத்துக்காட்டு: "சணல் பை கையிருப்பு எவ்வளவு உள்ளது?" அல்லது "இன்று எத்தனை ஆர்டர்கள் உள்ளன?"'
                : 'Example: "Check available stock." or "Show today\'s orders."'}
            </p>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              runCommand(input);
            }}
            className="flex gap-2"
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={
                isTamil
                  ? 'தமிழ் கட்டளையைத் தட்டச்சு செய்யவும்...'
                  : 'Type your command in English or Tamil...'
              }
              className="earthy-input"
            />
            <button type="submit" disabled={processing || !input.trim()} className="btn-primary">
              {processing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              {isTamil ? 'இயக்கு' : 'Run'}
            </button>
          </form>

          {error && (
            <div className="flex items-start gap-2 rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-3 text-xs text-[#B91C1C]">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {pendingAction && (
            <div className="space-y-2 rounded-xl border border-[#FDE68A] bg-[#FFFBEB] p-4 text-xs">
              <p className="text-sm font-bold text-[#92400E]">
                {isTamil ? 'உறுதிப்படுத்தல் தேவை' : 'Confirm Action Required'}
              </p>
              <p className="text-[#78350F]">
                {isTamil ? (
                  <>
                    <strong>{pendingAction.customerName}</strong> வாடிக்கையாளருக்கு{' '}
                    <strong>
                      {pendingAction.quantity}×{' '}
                      {PRODUCT_NAME_TA[pendingAction.productName] || pendingAction.productName}
                    </strong>{' '}
                    (மதிப்பு ₹{pendingAction.estimatedTotal}) ஆர்டர் சேர்க்கலாமா?
                  </>
                ) : (
                  <>
                    Create order for <strong>{pendingAction.quantity}× {pendingAction.productName}</strong> for{' '}
                    <strong>{pendingAction.customerName}</strong> (Estimated ₹{pendingAction.estimatedTotal})?
                  </>
                )}
              </p>
              <div className="flex gap-2">
                <button type="button" onClick={confirmAction} className="btn-primary text-xs">
                  <CheckCircle2 className="h-4 w-4" />{' '}
                  {isTamil ? 'உறுதிப்படுத்தி ஆர்டர் சேர்' : 'Confirm & Create Order'}
                </button>
                <button type="button" onClick={() => setPendingAction(null)} className="btn-secondary text-xs">
                  {isTamil ? 'ரத்து செய்' : 'Cancel'}
                </button>
              </div>
            </div>
          )}

          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-[#111827]">
              {isTamil ? 'குரல் உரையாடல் பதிவு' : 'Voice Interaction Log'}
            </h3>
            {history.length === 0 ? (
              <p className="rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-4 text-center text-xs text-[#6B7280]">
                {isTamil
                  ? 'இதுவரை கட்டளைகள் இயக்கப்படவில்லை. வலதுபுறம் உள்ள தமிழ் கட்டளைகளை அழுத்தவும் அல்லது மைக்கில் பேசவும்.'
                  : 'No commands executed yet. Click any sample command on the right or speak into the mic.'}
              </p>
            ) : (
              history.map((item) => (
                <div key={item.id} className="rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-3 text-xs">
                  <div className="flex justify-between text-[#6B7280]">
                    <span>
                      {isTamil ? 'கட்டளை: ' : 'Command: '}
                      <strong className="text-[#111827]">"{item.query}"</strong>
                    </span>
                    <span>{item.timestamp}</span>
                  </div>
                  <div className="mt-2 flex items-start justify-between gap-2 rounded-lg border border-[#A7F3D0] bg-[#ECFDF5] p-2.5 text-[#065F46]">
                    <p className="font-medium">{item.response.spokenText}</p>
                    <button
                      type="button"
                      onClick={() => speak(item.response.spokenText, item.response.replyLanguage)}
                      className="rounded-lg bg-white p-1.5 text-[#0F766E]"
                    >
                      <Volume2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="earthy-card space-y-4 p-5">
          <div>
            <h3 className="text-sm font-bold text-[#0F766E]">தமிழ் குரல் கட்டளைகள்</h3>
            <p className="text-xs text-[#6B7280]">உடனடியாகச் சோதிக்க அழுத்தவும்</p>
            <div className="mt-2 space-y-1.5">
              {TAMIL_EXAMPLES.map((cmd) => (
                <button
                  key={cmd}
                  type="button"
                  onClick={() => {
                    setLanguage('ta-IN');
                    setInput(cmd);
                    runCommand(cmd, 'ta-IN');
                  }}
                  className="block w-full rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3 py-2 text-left text-xs font-medium text-[#111827] hover:border-[#0F766E] hover:bg-[#F0FDFA]"
                >
                  "{cmd}"
                </button>
              ))}
            </div>
          </div>

          <div>
            <h3 className="text-sm font-bold text-[#2563EB]">English Voice Commands</h3>
            <div className="mt-2 space-y-1.5">
              {ENGLISH_EXAMPLES.map((cmd) => (
                <button
                  key={cmd}
                  type="button"
                  onClick={() => {
                    setLanguage('en-IN');
                    setInput(cmd);
                    runCommand(cmd, 'en-IN');
                  }}
                  className="block w-full rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3 py-2 text-left text-xs font-medium text-[#111827] hover:border-[#2563EB] hover:bg-[#EFF6FF]"
                >
                  "{cmd}"
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
