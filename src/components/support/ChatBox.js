'use client';

/**
 * Chat Box Component
 * Message thread for support tickets
 */

import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Send, Paperclip } from 'lucide-react';
import { timeAgo } from '../../lib/helpers.js';
import Avatar from '../ui/Avatar.js';
import { useAuth } from '../../hooks/useAuth.js';

export default function ChatBox({ messages = [], onSend, loading = false }) {
  const { user } = useAuth();
  const [message, setMessage] = useState('');
  const bottomRef = useRef(null);

  // Auto scroll to bottom on new messages
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = () => {
    if (!message.trim() || loading) return;
    onSend(message.trim());
    setMessage('');
  };

  return (
    <div className="flex flex-col h-full bg-gray-50 rounded-2xl overflow-hidden">
      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.length === 0 ? (
          <div className="flex items-center justify-center h-full">
            <p className="text-sm text-gray-400 font-medium">
              No messages yet. Start the conversation!
            </p>
          </div>
        ) : (
          messages.map((msg, i) => {
            const isOwn = msg.senderId?._id === user?.userId ||
                          msg.senderId === user?.userId;

            return (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className={`flex items-end gap-2 ${isOwn ? 'flex-row-reverse' : 'flex-row'}`}
              >
                <Avatar
                  name={msg.senderId?.name || 'User'}
                  size="sm"
                  className="flex-shrink-0 mb-1"
                />

                <div className={`max-w-xs lg:max-w-md ${isOwn ? 'items-end' : 'items-start'} flex flex-col gap-1`}>
                  {!isOwn && (
                    <span className="text-xs font-bold text-gray-500 ml-1">
                      {msg.senderId?.name || 'Support'}
                    </span>
                  )}
                  <div className={`
                    px-4 py-2.5 rounded-2xl text-sm font-medium leading-relaxed
                    ${isOwn
                      ? 'bg-indigo-600 text-white rounded-br-sm'
                      : 'bg-white text-gray-900 border border-gray-200 rounded-bl-sm shadow-sm'
                    }
                  `}>
                    {msg.message}
                  </div>
                  <span className={`text-xs text-gray-400 ${isOwn ? 'text-right' : ''}`}>
                    {timeAgo(msg.createdAt)}
                  </span>
                </div>
              </motion.div>
            );
          })
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input area */}
      <div className="p-4 bg-white border-t border-gray-100">
        <div className="flex items-end gap-2">
          <div className="flex-1 bg-gray-50 border-2 border-gray-200
                          hover:border-indigo-300 focus-within:border-indigo-400
                          rounded-2xl transition-all duration-200">
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSend();
                }
              }}
              placeholder="Type a message... (Enter to send)"
              rows={1}
              className="w-full px-4 py-3 text-sm font-medium text-gray-900
                         bg-transparent resize-none focus:outline-none
                         placeholder-gray-400"
              style={{ maxHeight: '120px' }}
            />
          </div>

          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={handleSend}
            disabled={!message.trim() || loading}
            className="w-11 h-11 bg-indigo-600 hover:bg-indigo-700
                       disabled:opacity-50 text-white rounded-2xl
                       flex items-center justify-center flex-shrink-0
                       shadow-md shadow-indigo-200 transition-all duration-200"
          >
            <Send size={18} />
          </motion.button>
        </div>
      </div>
    </div>
  );
}