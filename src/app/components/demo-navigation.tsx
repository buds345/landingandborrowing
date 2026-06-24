import React from 'react';
import { ChevronLeft, ChevronRight, Sparkles } from 'lucide-react';

interface DemoNavigationProps {
  currentChatId: string;
  onSwitchChat: (chatId: 'tx1' | 'tx2') => void;
}

export function DemoNavigation({ currentChatId, onSwitchChat }: DemoNavigationProps) {
  const chats = [
    { id: 'tx1', name: 'Sound System', itemId: '5', description: 'Complete rental with evidence' },
    { id: 'tx2', name: 'Power Drill', itemId: '3', description: 'Active negotiation' },
  ];

  const currentIndex = chats.findIndex(chat => chat.id === currentChatId);
  
  // If current chat is not one of the demo chats, don't show the demo navigation
  if (currentIndex === -1) {
    return null;
  }
  
  const currentChat = chats[currentIndex];
  const canGoPrev = currentIndex > 0;
  const canGoNext = currentIndex < chats.length - 1;

  return (
    <div className="fixed top-4 left-1/2 transform -translate-x-1/2 z-50 max-w-md w-full px-4">
      <div className="bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-2xl shadow-2xl p-4">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <div className="bg-white/20 backdrop-blur-sm rounded-full p-2">
              <Sparkles className="w-4 h-4" />
            </div>
            <span className="text-sm font-semibold">Demo Mode</span>
          </div>
        </div>

        <div className="flex items-center justify-between gap-3">
          <button
            onClick={() => canGoPrev && onSwitchChat(chats[currentIndex - 1].id as 'tx1' | 'tx2')}
            disabled={!canGoPrev}
            className={`bg-white/20 backdrop-blur-sm rounded-xl p-2 transition-all ${
              canGoPrev ? 'hover:bg-white/30 cursor-pointer' : 'opacity-30 cursor-not-allowed'
            }`}
          >
            <ChevronLeft className="w-5 h-5" />
          </button>

          <div className="flex-1 text-center">
            <div className="text-sm opacity-90">Chat Example {currentIndex + 1} of {chats.length}</div>
            <div className="font-bold">{currentChat.name}</div>
            <div className="text-xs opacity-75">{currentChat.description}</div>
          </div>

          <button
            onClick={() => canGoNext && onSwitchChat(chats[currentIndex + 1].id as 'tx1' | 'tx2')}
            disabled={!canGoNext}
            className={`bg-white/20 backdrop-blur-sm rounded-xl p-2 transition-all ${
              canGoNext ? 'hover:bg-white/30 cursor-pointer' : 'opacity-30 cursor-not-allowed'
            }`}
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>

        <div className="mt-3 flex gap-2 justify-center">
          {chats.map((chat, idx) => (
            <button
              key={chat.id}
              onClick={() => onSwitchChat(chat.id as 'tx1' | 'tx2')}
              className={`h-1.5 rounded-full transition-all ${
                currentChatId === chat.id ? 'w-8 bg-white' : 'w-1.5 bg-white/40 hover:bg-white/60'
              }`}
              title={chat.name}
            />
          ))}
        </div>
      </div>
    </div>
  );
}