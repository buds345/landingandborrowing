import React, { useState } from 'react';
import { ArrowLeft, Mail, User, MessageSquare, HelpCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Textarea } from '../ui/textarea';
import { apiFetch } from '../../../api/client';
import { MakhiAuthHeader } from '../brand/makhi-ui';

export function ContactUsView() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setIsLoading(true);

    try {
      const data = await apiFetch('/api/contact', {
        method: 'POST',
        body: JSON.stringify({ name, email, subject, message }),
      });
      setSuccess(data.message || 'Your message has been sent successfully.');
      setName('');
      setEmail('');
      setSubject('');
      setMessage('');
    } catch (err: any) {
      setError(err.message || 'Failed to send your message');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen makhi-screen flex flex-col">
      <MakhiAuthHeader />

      <div className="flex-1 px-6 py-8 pb-12 bg-white">
        <div className="max-w-md mx-auto">
          <Link
            to="/"
            className="inline-flex items-center text-[var(--makhi-brown)] hover:text-[var(--makhi-brown-dark)] mb-6 transition-colors"
          >
            <ArrowLeft className="w-5 h-5 mr-2" />
            Back to Sign In
          </Link>

          <h2 className="text-2xl font-bold text-[var(--makhi-brown-dark)] mb-4">Contact us</h2>
          <div className="makhi-card p-4 mb-6 flex items-start gap-3">
            <HelpCircle className="w-5 h-5 text-[var(--makhi-brown)] flex-shrink-0 mt-0.5" />
            <p className="text-sm text-[var(--makhi-text)]">
              Have a question about lending, borrowing, subscriptions, or your account? Send us a message and our team will respond as soon as possible.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <Label htmlFor="name" className="text-gray-700">Full Name</Label>
              <div className="relative mt-2">
                <User className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                <Input
                  id="name"
                  type="text"
                  placeholder="Your name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="pl-11 py-6 text-base"
                  required
                />
              </div>
            </div>

            <div>
              <Label htmlFor="email" className="text-gray-700">Email</Label>
              <div className="relative mt-2">
                <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                <Input
                  id="email"
                  type="email"
                  placeholder="your@email.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="pl-11 py-6 text-base"
                  required
                />
              </div>
            </div>

            <div>
              <Label htmlFor="subject" className="text-gray-700">Subject</Label>
              <div className="relative mt-2">
                <MessageSquare className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                <Input
                  id="subject"
                  type="text"
                  placeholder="How can we help?"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="pl-11 py-6 text-base"
                  required
                />
              </div>
            </div>

            <div>
              <Label htmlFor="message" className="text-gray-700">Message</Label>
              <Textarea
                id="message"
                placeholder="Tell us more about your question or issue..."
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="mt-2 min-h-32 text-base"
                required
              />
            </div>

            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
                {error}
              </div>
            )}

            {success && (
              <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg text-sm">
                {success}
              </div>
            )}

            <button
              type="submit"
              className="w-full makhi-btn-primary py-4 text-base disabled:opacity-60"
              disabled={isLoading}
            >
              {isLoading ? 'Sending...' : 'Send message'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
