import React, { useRef, useState } from 'react';
import { MessageCircle, Send, User } from '../components/icons';
import Header from '../components/Header';
import { notify } from '../components/Toaster';
import { useAuth } from '../contexts/AuthContext';
import { saveContactMessage, MESSAGE_MAX } from '../services/adminService';
import { tr } from '../utils/tr';
import emailjs from '@emailjs/browser';
import Layout from '../components/Layout';
import { useTranslation } from '../hooks/useTranslation';

const ContactPage: React.FC = () => {
  const { t } = useTranslation();
  const { user } = useAuth();
  const form = useRef<HTMLFormElement>(null);
  
  const [isSending, setIsSending] = useState(false);
  
  const sendEmail = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!form.current) return;
    const data = new FormData(form.current);
    const name = String(data.get('user_name') || '').trim();
    const message = String(data.get('message') || '').trim();
    if (!message) { notify(tr('اكتب الرسالة أولاً')); return; }
    setIsSending(true);
    try {
      // The message lands in the admin dashboard (and the admin's phone); the reply comes back
      // inside the site, so no email address is needed.
      const saved = await saveContactMessage(user, { name, email: '', message });
      // Copy to the site owner's inbox as before. If the message is already saved, a failed copy
      // doesn't matter; if it isn't (offline), the copy is the only way, so wait for it.
      const copy = emailjs.sendForm('service_urhagje', 'template_kas36sh', form.current, { publicKey: 'CscpnAXudUmh_XgeT' });
      if (saved) copy.catch(err => console.warn('EmailJS copy not sent:', err?.text || err));
      else await copy;
      notify(t('contactPage.successMessage'), 'success');
      form.current?.reset();
    } catch (err) {
      console.error('Contact message not saved', err);
      notify(tr('تعذر إرسال الرسالة'));
    } finally {
      setIsSending(false);
    }
  };

  return (
    <Layout>
      <Header title={t('contactPage.title')} showBackButton backTo="/" />
      <div className="mx-auto w-full max-w-md mt-4">
        <section className="glass-card rounded-[2rem] p-5 sm:p-7 animate-scale-in">
          <div className="flex items-center gap-3 mb-6">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-violet-100 text-violet-700 dark:bg-violet-900/40 dark:text-violet-300">
              <MessageCircle className="w-6 h-6" aria-hidden="true" />
            </span>
            <p className="text-sm leading-6 text-slate-600 dark:text-slate-300">{t('contactPage.description')}</p>
          </div>

          <form ref={form} onSubmit={sendEmail} className="space-y-4">
            <div>
              <label htmlFor="user_name" className="field-label">{t('contactPage.name')}</label>
              <div className="relative">
                <User className="pointer-events-none absolute inset-y-0 start-3 my-auto w-5 h-5 text-slate-400" aria-hidden="true" />
                <input type="text" name="user_name" id="user_name" required autoComplete="name" placeholder={t('contactPage.name')} className="field ps-11" />
              </div>
            </div>

            <input type="hidden" name="user_email" value={user?.username ? `@${user.username}` : ''} />

            <div>
              <label htmlFor="message" className="field-label">{t('contactPage.message')}</label>
              <textarea name="message" id="message" required maxLength={MESSAGE_MAX} rows={5} placeholder={t('contactPage.message')} className="field resize-none" />
            </div>

            <button type="submit" disabled={isSending} className="btn-primary w-full justify-center py-3.5 text-base disabled:opacity-60">
              {isSending ? t('contactPage.sending') : t('contactPage.send')}
              {!isSending && <Send className="w-5 h-5 rtl:-scale-x-100" aria-hidden="true" />}
            </button>
          </form>
        </section>
      </div>
    </Layout>
  );
};

export default ContactPage;
