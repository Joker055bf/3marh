import React, { useRef, useState } from 'react';
import { ChevronLeft, CircleCheck, CircleExclamationPoint, Mail, Send, User } from 'lucide-react';
import { tr } from '../utils/tr';
import { useNavigate } from 'react-router-dom';
import emailjs from '@emailjs/browser';
import Layout from '../components/Layout';
import { useTranslation } from '../hooks/useTranslation';

const ContactPage: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const form = useRef<HTMLFormElement>(null);
  
  const [isSending, setIsSending] = useState(false);
  const [success, setSuccess] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const sendEmail = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSending(true);
    setSuccess(null);
    setError(null);

    if (form.current) {
      emailjs
        .sendForm(
          'service_urhagje',    // Gmail Service ID
          'template_kas36sh',   // Contact Form Template ID
          form.current,
          {
            publicKey: 'CscpnAXudUmh_XgeT', // Public Key الصحيح (X كبيرة)
          }
        )
        .then(
          () => {
            setIsSending(false);
            setSuccess(t('contactPage.successMessage'));
            form.current?.reset();
          },
          (err) => {
            setIsSending(false);
            // Fallback: open mailto so the message is never lost
            const formData = new FormData(form.current!);
            const name = formData.get('user_name') as string;
            const email = formData.get('user_email') as string;
            const message = formData.get('message') as string;
            const mailtoLink = `mailto:joker.bo.jd@gmail.com?subject=رسالة من ${encodeURIComponent(name)} - ${encodeURIComponent(email)}&body=${encodeURIComponent(message)}`;
            window.open(mailtoLink, '_blank');
            setSuccess(tr('تم فتح تطبيق البريد لإرسال رسالتك مباشرة'));
            form.current?.reset();
            console.error('EmailJS failed, opened mailto fallback:', err.text);
          }
        );
    }
  };

  return (
    <Layout>
      <div className="min-h-[calc(100dvh-2rem)] py-4 flex flex-col items-center justify-center">
        {/* Header */}
        <div className="w-full max-w-md flex items-center mb-6 relative">
          <button
            onClick={() => navigate(-1)}
            aria-label={tr('رجوع')}
            className="absolute start-0 icon-btn bg-white/70 dark:bg-slate-800/70"
          >
            <ChevronLeft className="w-5 h-5 rtl:rotate-180" aria-hidden="true" />
          </button>
          <h1 className="font-display text-2xl font-bold text-center w-full text-slate-950 dark:text-white">
            {t('contactPage.title')}
          </h1>
        </div>

        {/* Contact Form Card */}
        <div className="glass-card rounded-[2rem] w-full max-w-md overflow-hidden relative animate-scale-in">
          
          <div className="text-center mb-8">
            <div className="w-16 h-16 bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 rounded-full flex items-center justify-center mx-auto mb-4 shadow-inner">
              <Mail className="w-8 h-8" aria-hidden="true" />
            </div>
            <p className="text-slate-600 dark:text-slate-300 text-sm">
              {t('contactPage.description')}
            </p>
          </div>

          {success && (
            <div className="mb-6 p-4 bg-green-100 dark:bg-green-900/30 border border-green-200 dark:border-green-800 rounded-xl text-green-700 dark:text-green-400 text-sm font-medium animate-fade-in flex items-start gap-3">
              <CircleCheck className="w-5 h-5 mt-0.5 shrink-0" aria-hidden="true" />
              {success}
            </div>
          )}

          {error && (
            <div className="mb-6 p-4 bg-red-100 dark:bg-red-900/30 border border-red-200 dark:border-red-800 rounded-xl text-red-700 dark:text-red-400 text-sm font-medium animate-fade-in flex items-start gap-3">
              <CircleExclamationPoint className="w-5 h-5 mt-0.5 shrink-0" aria-hidden="true" />
              {error}
            </div>
          )}

          <form ref={form} onSubmit={sendEmail} className="space-y-5">
            <div>
              <label htmlFor="user_name" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5 ml-1">
                {t('contactPage.name')}
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none text-slate-400">
                  <User className="w-5 h-5" aria-hidden="true" />
                </div>
                <input
                  type="text"
                  name="user_name"
                  id="user_name"
                  required
                  placeholder={t('contactPage.name')}
                  className="block w-full pl-3 pr-10 py-3 text-slate-900 dark:text-slate-100 bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 rounded-2xl focus:ring-4 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all shadow-sm"
                />
              </div>
            </div>

            <div>
              <label htmlFor="user_email" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5 ml-1">
                {t('contactPage.email')}
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none text-slate-400">
                  <Mail className="w-5 h-5" aria-hidden="true" />
                </div>
                <input
                  type="email"
                  name="user_email"
                  id="user_email"
                  required
                  placeholder={t('contactPage.email')}
                  className="block w-full pl-3 pr-10 py-3 text-slate-900 dark:text-slate-100 bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 rounded-2xl focus:ring-4 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all shadow-sm"
                />
              </div>
            </div>

            <div>
              <label htmlFor="message" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5 ml-1">
                {t('contactPage.message')}
              </label>
              <textarea
                name="message"
                id="message"
                required
                rows={4}
                placeholder={t('contactPage.message')}
                className="block w-full px-4 py-3 text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 rounded-2xl focus:ring-4 focus:ring-blue-500/15 focus:border-slate-900 outline-none transition-all shadow-sm resize-none dark:focus:border-slate-300"
              ></textarea>
            </div>

            <button
              type="submit"
              disabled={isSending}
              className={`w-full py-3.5 px-4 rounded-xl text-white font-bold text-lg shadow-lg transition-all duration-300 flex items-center justify-center gap-2 
                ${isSending ? 'bg-blue-400 cursor-not-allowed' : 'bg-slate-950 dark:bg-white dark:text-slate-950 hover:bg-slate-800 dark:hover:bg-slate-200 transform hover:-translate-y-1 active:scale-95 '}`}
            >
              {isSending ? (
                <>
                  <svg className="animate-spin -ml-1 mr-2 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  {t('contactPage.sending')}
                </>
              ) : (
                <>
                  <span>{t('contactPage.send')}</span>
                  <Send className="w-5 h-5 -rotate-90" aria-hidden="true" />
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    </Layout>
  );
};

export default ContactPage;
