import { MessageCircle, Edit, Copy, RefreshCw } from 'lucide-react';
import { useState } from 'react';

const ClientMessage = ({ questions, onRegenerate, onEdit }) => {
  const [message, setMessage] = useState('');
  const [showMessage, setShowMessage] = useState(false);
  
  // Generate professional message from questions
  const generateMessage = () => {
    if (!questions || questions.length === 0) {
      return 'Thank you for sharing your project requirements. Before starting development, please provide additional details to ensure we understand your expectations correctly.';
    }
    
    const questionsList = questions.map((q, i) => `${i + 1}. ${q.question}`).join('\n');
    
    return `Hello,

Thank you for sharing your project requirements.

Before starting development, I would like to clarify a few details to ensure that we understand your expectations correctly.

${questionsList}

Once these details are confirmed, we can prepare a more accurate project scope.

Thank you.`;
  };
  
  const handleEdit = (newMessage) => {
    setMessage(newMessage);
    onEdit?.(newMessage);
  };
  
  return (
    <section className="pt-6" aria-labelledby="message-title">
      <h2 id="message-title" className="text-xl font-semibold text-navy mb-6">
        <MessageCircle className="text-navy mr-2" /> Generate Client Clarification Message
      </h2>
      
      <button
        onClick={() => {
          setMessage(generateMessage());
          setShowMessage(true);
        }}
        className="w-full bg-gray-50 border border-gray-200 rounded-md py-3 text-left text-sm text-gray-600 hover:border-navy transition-colors"
      >
        {showMessage ? 'Message Generated' : 'Generate Message'}
      </button>
      
      {showMessage && (
        <div className="mt-4 bg-white rounded-lg p-6 border border-gray-200 max-h-80 overflow-y-auto">
          <p className="text-gray-700 whitespace-pre-wrap">{message}</p>
        </div>
      )}
      
      {/* Action buttons */}
      <div className="mt-4 flex gap-2">
        <button
          onClick={() => setShowMessage(false)}
          className="flex-1 bg-gray-200 text-gray-700 rounded-md py-2 px-3 text-sm font-medium hover:bg-gray-300 transition-colors"
        >
          Close
        </button>
        <button
          onClick={() => onEdit(generateMessage())}
          className="flex-1 bg-teal-600 text-white rounded-md py-2 px-3 text-sm font-medium hover:bg-teal-700 transition-colors"
        >
          Use This
        </button>
      </div>
    </section>
  );
};

export default ClientMessage;