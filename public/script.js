const form = document.getElementById('chat-form');
const input = document.getElementById('user-input');
const chatBox = document.getElementById('chat-box');

form.addEventListener('submit', async function (e) {
  e.preventDefault();
  
  const userMessage = input.value.trim();
  if (!userMessage) return;
  
  appendMessage('user', userMessage);
  input.value = '';
  
  // Tampilkan pesan thinking sementara dengan typing indicator
  const thinkingMessage = appendTypingIndicator();
  
  try {
    // Kirim request ke backend
    const response = await fetch('/api/chat', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        messages: [
          {
            role: 'user',
            content: userMessage
          }
        ]
      })
    });
    
    if (response.ok) {
      const data = await response.json();
      
      if (data.result) {
        // Update pesan thinking dengan response AI yang sudah diformat
        updateMessageContent(thinkingMessage, data.result);
      } else {
        thinkingMessage.innerHTML = '<div class="message bot">Sorry, no response received.</div>';
      }
    } else {
      thinkingMessage.innerHTML = '<div class="message bot">Failed to get response from server.</div>';
    }
    
  } catch (error) {
    // Handle network error
    thinkingMessage.innerHTML = '<div class="message bot">Failed to get response from server.</div>';
    console.error('Error:', error);
  }
});

function appendMessage(sender, text) {
  const li = document.createElement('li');
  li.className = `flex flex-col ${sender === 'user' ? 'items-end' : 'items-start'}`;
  
  // Add timestamp
  const timestamp = document.createElement('div');
  timestamp.className = 'text-right text-xs';
  timestamp.textContent = getCurrentTime();
  
  // Add message content
  const messageDiv = document.createElement('div');
  messageDiv.className = `w-fit rounded-lg px-2 py-1 text-sm ${
    sender === 'user' 
      ? 'bg-blue-600/70 text-white' 
      : 'bg-gray-100'
  }`;
  messageDiv.textContent = text;
  
  li.appendChild(timestamp);
  li.appendChild(messageDiv);
  chatBox.appendChild(li);
  chatBox.scrollTop = chatBox.scrollHeight;
  return li;
}

function appendTypingIndicator() {
  const li = document.createElement('li');
  li.className = 'flex flex-col items-start';
  
  // Add timestamp
  const timestamp = document.createElement('div');
  timestamp.className = 'text-right text-xs';
  timestamp.textContent = getCurrentTime();
  
  // Add typing indicator
  const typingDiv = document.createElement('div');
  typingDiv.className = 'flex w-fit items-center gap-1 rounded-lg bg-gray-100 px-2 py-2.5 text-sm';
  
  for (let i = 0; i < 3; i++) {
    const dot = document.createElement('div');
    dot.className = `size-2 rounded-full ${i === 1 ? 'bg-gray-400' : 'bg-gray-300'}`;
    typingDiv.appendChild(dot);
  }
  
  li.appendChild(timestamp);
  li.appendChild(typingDiv);
  chatBox.appendChild(li);
  chatBox.scrollTop = chatBox.scrollHeight;
  return li;
}

function updateMessageContent(messageElement, content) {
  // Remove typing indicator
  const typingIndicator = messageElement.querySelector('.flex.w-fit.items-center');
  if (typingIndicator) {
    typingIndicator.remove();
  }
  
  // Create new message content
  const messageDiv = document.createElement('div');
  messageDiv.className = 'w-fit rounded-lg bg-gray-100 px-2 py-1 text-sm';
  
  // Check if content contains HTML tags
  if (content.includes('<') && content.includes('>')) {
    // Render HTML content with proper sanitization
    messageDiv.innerHTML = sanitizeHTML(content);
    
    // Add proper styling to HTML elements
    const paragraphs = messageDiv.querySelectorAll('p');
    paragraphs.forEach(p => {
      p.style.margin = '8px 0';
      p.style.lineHeight = '1.6';
      p.style.textAlign = 'justify';
    });
    
    const lists = messageDiv.querySelectorAll('ul, ol');
    lists.forEach(list => {
      list.style.margin = '8px 0';
      list.style.paddingLeft = '16px';
    });
    
    const listItems = messageDiv.querySelectorAll('li');
    listItems.forEach(li => {
      li.style.margin = '4px 0';
      li.style.lineHeight = '1.5';
    });
    
    const codeBlocks = messageDiv.querySelectorAll('pre');
    codeBlocks.forEach(pre => {
      pre.style.background = '#f8f9fa';
      pre.style.padding = '8px';
      pre.style.borderRadius = '4px';
      pre.style.border = '1px solid #dee2e6';
      pre.style.overflowX = 'auto';
      pre.style.margin = '6px 0';
      pre.style.fontFamily = "'Courier New', monospace";
      pre.style.fontSize = '0.8em';
    });
    
    const inlineCode = messageDiv.querySelectorAll('code');
    inlineCode.forEach(code => {
      if (!code.parentElement.tagName.toLowerCase() === 'pre') {
        code.style.background = '#f8f9fa';
        code.style.padding = '2px 4px';
        code.style.borderRadius = '3px';
        code.style.fontFamily = "'Courier New', monospace";
        code.style.fontSize = '0.85em';
      }
    });
    
  } else {
    // Render plain text with line breaks
    messageDiv.textContent = content;
  }
  
  // Add the new message content
  messageElement.appendChild(messageDiv);
  
  // Scroll to bottom
  chatBox.scrollTop = chatBox.scrollHeight;
}

function sanitizeHTML(html) {
  // Basic HTML sanitization for security
  const allowedTags = ['p', 'br', 'strong', 'em', 'code', 'pre', 'ul', 'ol', 'li', 'blockquote'];
  const allowedAttributes = ['class', 'style'];
  
  // Create a temporary div to parse HTML
  const tempDiv = document.createElement('div');
  tempDiv.innerHTML = html;
  
  // Remove any script tags or potentially dangerous elements
  const scripts = tempDiv.querySelectorAll('script, iframe, object, embed, form, input, button');
  scripts.forEach(el => el.remove());
  
  // Clean up any unwanted attributes
  const allElements = tempDiv.querySelectorAll('*');
  allElements.forEach(el => {
    const allowedAttrs = {};
    allowedAttributes.forEach(attr => {
      if (el.hasAttribute(attr)) {
        allowedAttrs[attr] = el.getAttribute(attr);
      }
    });
    
    // Remove all attributes
    Array.from(el.attributes).forEach(attr => el.removeAttribute(attr.name));
    
    // Restore allowed attributes
    Object.entries(allowedAttrs).forEach(([attr, value]) => {
      el.setAttribute(attr, value);
    });
  });
  
  return tempDiv.innerHTML;
}

function getCurrentTime() {
  const now = new Date();
  const hours = now.getHours();
  const minutes = now.getMinutes();
  const ampm = hours >= 12 ? 'PM' : 'AM';
  const displayHours = hours % 12 || 12;
  const displayMinutes = minutes.toString().padStart(2, '0');
  return `${displayHours}:${displayMinutes} ${ampm}`;
}

// Event listener untuk input keydown (Enter key)
input.addEventListener('keydown', function(e) {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    form.dispatchEvent(new Event('submit'));
  }
});

// Focus pada input saat halaman dimuat
document.addEventListener('DOMContentLoaded', function() {
  input.focus();
});
