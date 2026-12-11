import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Mic,
  MicOff,
  Send,
  Volume2,
  X,
  Loader2,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
} from 'lucide-react';
import { apiRequest } from '../services/api';
import { useAuth } from '../context/AuthContext';

const SAMPLE_COMMANDS = {
  'ta-IN': [
    'இன்று எத்தனை ஆர்டர்கள் உள்ளன?',
    'சணல் பை கையிருப்பு எவ்வளவு உள்ளது?',
    'இன்றைய வருகைப் பதிவைக் காட்டு.',
    'நிலுவை ஊதியம் எவ்வளவு உள்ளது?',
    'உற்பத்தி நிலை என்ன?',
    'புதிய ஆர்டர் சேர்க்கவும்.',
  ],
  'en-IN': [
    "Show today's orders.",
    'Check available stock.',
    'Show artisan attendance.',
    'Show pending payments.',
    'What is the production status?',
  ],
};

const PRODUCT_NAME_TA = {
  'Jute Shopping Bag': 'சணல் ஷாப்பிங் பை',
  'Cotton Tote Bag': 'பருத்தி டோட் பை',
  'Printed Hand Bag': 'அச்சிடப்பட்ட கைப்பை',
  'Embroidered Bag': 'எம்பிராய்டரி பை',
  'Small Gift Bag': 'சிறிய பரிசுப் பை',
  'Woven Sling Bag': 'நெய்த ஸ்லிங் பை',
};

export default function FloatingVoiceAssistant() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [language, setLanguage] = useState(user?.preferredLanguage || 'ta-IN');
  const [listening, setListening] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [inputText, setInputText] = useState('');
  const [recognizedText, setRecognizedText] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [responseObj, setResponseObj] = useState(null);
  const [pendingAction, setPendingAction] = useState(null);
  const [speaking, setSpeaking] = useState(false);

  const recognitionRef = useRef(null);
  const isTamil = language === 'ta-IN';

  useEffect(() => {
    if (user?.preferredLanguage) setLanguage(user.preferredLanguage);
  }, [user]);

  const speakText = (text, lang) => {
    if (!('speechSynthesis' in window) || !text) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    const targetLang = lang || language;
    utterance.lang = targetLang;
    const voices = window.speechSynthesis.getVoices();
    const matchedVoice =
      voices.find((v) => v.lang.toLowerCase().startsWith(targetLang.toLowerCase().slice(0, 2))) ||
      voices.find((v) => v.lang.toLowerCase().includes('in'));
    if (matchedVoice) utterance.voice = matchedVoice;
    utterance.rate = 0.95;
    utterance.onstart = () => setSpeaking(true);
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);
    window.speechSynthesis.speak(utterance);
  };

  const executeVoiceCommand = async (textToRun) => {
    if (!textToRun.trim()) return;
    setErrorMsg('');
    setRecognizedText(textToRun);
    setProcessing(true);
    setPendingAction(null);
    try {
      const res = await apiRequest('/voice/command', {
        method: 'POST',
        body: JSON.stringify({ text: textToRun, language }),
      });
      setResponseObj(res);
      if (res.requiresConfirmation && res.pendingAction) {
        setPendingAction(res.pendingAction);
      }
      speakText(res.spokenText, res.replyLanguage || language);
    } catch (err) {
      setErrorMsg(
        err.message ||
          (isTamil ? 'குரல் கட்டளையைச் செயல்படுத்த முடியவில்லை' : 'Failed to process voice command')
      );
      setResponseObj(null);
    } finally {
      setProcessing(false);
    }
  };

  const handleConfirmAction = async () => {
    if (!pendingAction) return;
    setProcessing(true);
    setErrorMsg('');
    try {
      const res = await apiRequest('/voice/confirm', {
        method: 'POST',
        body: JSON.stringify({ ...pendingAction, language }),
      });
      setPendingAction(null);
      setResponseObj(res);
      speakText(res.spokenText, res.replyLanguage || language);
    } catch (err) {
      setErrorMsg(
        err.message ||
          (isTamil ? 'செயலை உறுதிப்படுத்த முடியவில்லை' : 'Failed to execute confirmed action')
      );
    } finally {
      setProcessing(false);
    }
  };

  const startListening = () => {
    setErrorMsg('');
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setErrorMsg(
        isTamil
          ? 'இந்த உலாவியில் குரல் பதிவு ஆதரிக்கப்படவில்லை. கீழே தட்டச்சு செய்யவும் அல்லது கட்டளைகளை அழுத்தவும்.'
          : 'Browser speech recognition is not supported here. Please use the text input or quick command chips below.'
      );
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.lang = language;
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;

      recognition.onstart = () => setListening(true);
      recognition.onresult = (event) => {
        const transcript = event.results[0][0].transcript;
        setInputText(transcript);
        executeVoiceCommand(transcript);
      };
      recognition.onerror = (event) => {
        setListening(false);
        if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
          setErrorMsg(
            isTamil
              ? 'மைக்ரோஃபோன் அனுமதி மறுக்கப்பட்டது. உலாவி அமைப்புகளில் அனுமதி வழங்கவும் அல்லது கீழே தட்டச்சு செய்யவும்.'
              : 'Microphone permission denied. Enable mic access in browser settings or type your command below.'
          );
        } else if (event.error === 'no-speech') {
          setErrorMsg(
            isTamil
              ? 'குரல் கேட்கவில்லை. தெளிவாகப் பேசவும் அல்லது கீழே தட்டச்சு செய்யவும்.'
              : 'No speech detected. Please speak clearly or use text input.'
          );
        } else {
          setErrorMsg(
            isTamil
              ? `குரல் பிழை (${event.error}). கீழே உள்ள உரைப் பெட்டியைப் பயன்படுத்தவும்.`
              : `Voice capture error (${event.error}). Use text input fallback below.`
          );
        }
      };
      recognition.onend = () => setListening(false);

      recognitionRef.current = recognition;
      recognition.start();
    } catch {
      setListening(false);
      setErrorMsg(
        isTamil
          ? 'மைக்ரோஃபோனைத் தொடங்க முடியவில்லை. கீழே தட்டச்சு செய்யவும்.'
          : 'Unable to start microphone. Use text fallback below.'
      );
    }
  };

  const stopListening = () => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
    }
    setListening(false);
  };

  return (
    <div className="no-print fixed bottom-5 right-5 z-40">
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 14, scale: 0.95 }}
            transition={{ type: 'spring', stiffness: 360, damping: 28 }}
            className="mb-3 w-[360px] max-w-[92vw] overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white text-[#111827] shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#E5E7EB] bg-[#0F766E] px-4 py-3 text-white">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-[#A7F3D0]" />
                <div>
                  <p className="text-sm font-semibold">
                    {isTamil ? 'தமிழ் குரல் உதவியாளர்' : 'Tamil & English Voice ERP'}
                  </p>
                  <p className="text-[11px] text-[#CCFBF1]">
                    {isTamil ? 'குரல் பதிவு + பதில் உரை' : 'Speech-to-Text + Voice Reply'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-lg p-1 text-white/80 hover:bg-white/15 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3 p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[#6B7280]">
                  {isTamil ? 'மொழி:' : 'Voice Language:'}
                </span>
                <div className="flex rounded-xl border border-[#E5E7EB] bg-[#F3F4F6] p-0.5">
                  <button
                    type="button"
                    onClick={() => setLanguage('ta-IN')}
                    className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                      isTamil ? 'bg-[#0F766E] text-white shadow-xs' : 'text-[#4B5563]'
                    }`}
                  >
                    தமிழ்
                  </button>
                  <button
                    type="button"
                    onClick={() => setLanguage('en-IN')}
                    className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                      !isTamil ? 'bg-[#0F766E] text-white shadow-xs' : 'text-[#4B5563]'
                    }`}
                  >
                    English
                  </button>
                </div>
              </div>

              <div className="flex flex-col items-center rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-3">
                <button
                  type="button"
                  onClick={listening ? stopListening : startListening}
                  disabled={processing}
                  className={`flex h-14 w-14 items-center justify-center rounded-full shadow-md transition ${
                    listening
                      ? 'animate-pulse bg-[#DC2626] text-white'
                      : 'bg-[#0F766E] text-white hover:bg-[#0D625B]'
                  }`}
                >
                  {listening ? <MicOff className="h-6 w-6" /> : <Mic className="h-6 w-6" />}
                </button>
                <p className="mt-2 text-xs font-medium text-[#4B5563]">
                  {listening
                    ? isTamil
                      ? 'தமிழில் கேட்கிறது... நிறுத்த அழுத்தவும்'
                      : 'Listening... Tap to stop'
                    : processing
                    ? isTamil
                      ? 'கட்டளை செயல்படுத்தப்படுகிறது...'
                      : 'Processing command...'
                    : isTamil
                    ? 'தமிழில் பேச மைக்கை அழுத்தவும்'
                    : 'Tap mic & speak in Tamil or English'}
                </p>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  executeVoiceCommand(inputText);
                }}
                className="flex gap-2"
              >
                <input
                  type="text"
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  placeholder={
                    isTamil
                      ? 'எ.கா: சணல் பை கையிருப்பு எவ்வளவு?'
                      : 'Type command (e.g. Show pending payments)'
                  }
                  className="earthy-input text-xs"
                />
                <button type="submit" disabled={processing || !inputText.trim()} className="btn-primary px-3">
                  {processing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                </button>
              </form>

              <div className="flex flex-wrap gap-1.5">
                {(SAMPLE_COMMANDS[language] || SAMPLE_COMMANDS['en-IN']).slice(0, 4).map((cmd) => (
                  <button
                    key={cmd}
                    type="button"
                    onClick={() => {
                      setInputText(cmd);
                      executeVoiceCommand(cmd);
                    }}
                    className="rounded-lg border border-[#E5E7EB] bg-[#F9FAFB] px-2 py-1 text-[11px] font-medium text-[#374151] hover:border-[#0F766E] hover:bg-[#F0FDFA]"
                  >
                    {cmd}
                  </button>
                ))}
              </div>

              {recognizedText && (
                <div className="rounded-xl bg-[#F3F4F6] px-3 py-2 text-xs">
                  <span className="font-semibold text-[#0F766E]">
                    {isTamil ? 'கேட்கப்பட்டது: ' : 'Recognized: '}
                  </span>
                  <span className="text-[#111827]">"{recognizedText}"</span>
                </div>
              )}

              {errorMsg && (
                <div className="flex items-start gap-2 rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-3 text-xs text-[#B91C1C]">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {responseObj && (
                <div className="space-y-2 rounded-xl border border-[#A7F3D0] bg-[#ECFDF5] p-3 text-xs">
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-medium text-[#065F46]">{responseObj.spokenText}</p>
                    <button
                      type="button"
                      onClick={() => speakText(responseObj.spokenText, responseObj.replyLanguage)}
                      title={isTamil ? 'மீண்டும் கேட்க' : 'Replay spoken response'}
                      className={`rounded-lg p-1.5 ${
                        speaking ? 'bg-[#0F766E] text-white' : 'bg-white text-[#0F766E]'
                      }`}
                    >
                      <Volume2 className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  {responseObj.navigateTo && !pendingAction && (
                    <button
                      type="button"
                      onClick={() => {
                        navigate(responseObj.navigateTo);
                        setOpen(false);
                      }}
                      className="text-[11px] font-semibold text-[#0F766E] underline"
                    >
                      {isTamil
                        ? 'சம்பந்தப்பட்ட பக்கத்தைத் திற →'
                        : `Open ${responseObj.navigateTo.replace('/', '')} page →`}
                    </button>
                  )}
                </div>
              )}

              {pendingAction && (
                <div className="space-y-2 rounded-xl border border-[#FDE68A] bg-[#FFFBEB] p-3 text-xs">
                  <p className="font-semibold text-[#92400E]">
                    {isTamil ? 'உறுதிப்படுத்தல் தேவை' : 'Confirm Action Required'}
                  </p>
                  <p className="text-[#78350F]">
                    {isTamil ? (
                      <>
                        {pendingAction.customerName} வாடிக்கையாளருக்கு{' '}
                        <strong>
                          {pendingAction.quantity}×{' '}
                          {PRODUCT_NAME_TA[pendingAction.productName] || pendingAction.productName}
                        </strong>{' '}
                        (மொத்தம் ₹{pendingAction.estimatedTotal}) ஆர்டர் சேர்க்கலாமா?
                      </>
                    ) : (
                      <>
                        Create order for <strong>{pendingAction.quantity}x {pendingAction.productName}</strong>{' '}
                        (Customer: {pendingAction.customerName}, Total: ₹{pendingAction.estimatedTotal})?
                      </>
                    )}
                  </p>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={handleConfirmAction}
                      disabled={processing}
                      className="btn-primary px-3 py-1.5 text-xs"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />{' '}
                      {isTamil ? 'உறுதிப்படுத்தி சேர்' : 'Confirm & Save'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setPendingAction(null)}
                      className="btn-secondary px-3 py-1.5 text-xs"
                    >
                      {isTamil ? 'ரத்து செய்' : 'Cancel'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.button
        whileHover={{ scale: 1.04 }}
        whileTap={{ scale: 0.96 }}
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="flex items-center gap-2 rounded-full bg-[#0F766E] px-4 py-3 text-sm font-semibold text-white shadow-xl transition hover:bg-[#0D625B]"
        title="குரல் உதவியாளர் / Voice Assistant"
      >
        <Mic className="h-5 w-5" />
        <span className="hidden sm:inline">
          {isTamil ? 'குரல் உதவி (தமிழ்)' : 'Voice ERP (தமிழ் / EN)'}
        </span>
      </motion.button>
    </div>
  );
}
