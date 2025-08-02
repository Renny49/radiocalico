const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const app = express();
const PORT = 3000;

app.use(express.json());
app.use(express.static('public'));

const db = new sqlite3.Database('./database.db', (err) => {
  if (err) {
    console.error('Error opening database:', err.message);
  } else {
    console.log('Connected to SQLite database');
  }
});

db.serialize(() => {
  db.run(`CREATE TABLE IF NOT EXISTS comments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    comment TEXT NOT NULL,
    status TEXT DEFAULT 'pending',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);
  
  // Add parent_id column if it doesn't exist
  db.run(`PRAGMA table_info(comments)`, [], (err, result) => {
    if (err) {
      console.error('Error checking table structure:', err);
      return;
    }
  });
  
  db.run(`ALTER TABLE comments ADD COLUMN parent_id INTEGER`, (err) => {
    if (err && !err.message.includes('duplicate column name')) {
      console.error('Error adding parent_id column:', err.message);
    } else if (!err) {
      console.log('Added parent_id column to comments table');
    }
  });
});

app.get('/', (req, res) => {
  res.send(`
    <!DOCTYPE html>
    <html lang="en">
    <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Radio Calico - Online Radio Player</title>
        <script src="https://cdn.jsdelivr.net/npm/hls.js@latest"></script>
        <style>
            * {
                margin: 0;
                padding: 0;
                box-sizing: border-box;
            }

            body {
                font-family: 'Arial', sans-serif;
                background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                min-height: 100vh;
                color: white;
            }

            .container {
                max-width: 1200px;
                margin: 0 auto;
                padding: 20px;
            }

            .header {
                text-align: center;
                margin-bottom: 40px;
            }

            .header h1 {
                font-size: 3em;
                font-weight: 300;
                text-shadow: 0 2px 4px rgba(0, 0, 0, 0.3);
                margin-bottom: 10px;
            }

            .main-content {
                display: grid;
                grid-template-columns: 1fr 1fr;
                gap: 40px;
                align-items: start;
            }

            .radio-player {
                background: rgba(255, 255, 255, 0.1);
                backdrop-filter: blur(10px);
                border-radius: 20px;
                padding: 40px;
                box-shadow: 0 8px 32px rgba(31, 38, 135, 0.37);
                border: 1px solid rgba(255, 255, 255, 0.18);
                text-align: center;
            }

            .player-controls {
                margin: 30px 0;
            }

            .play-button {
                background: rgba(255, 255, 255, 0.2);
                border: 2px solid rgba(255, 255, 255, 0.3);
                border-radius: 50%;
                width: 80px;
                height: 80px;
                font-size: 24px;
                color: white;
                cursor: pointer;
                transition: all 0.3s ease;
                display: inline-flex;
                align-items: center;
                justify-content: center;
                margin-bottom: 20px;
            }

            .play-button:hover {
                background: rgba(255, 255, 255, 0.3);
                transform: scale(1.05);
            }

            .volume-control {
                display: flex;
                align-items: center;
                justify-content: center;
                gap: 15px;
                margin-top: 20px;
            }

            .volume-slider {
                -webkit-appearance: none;
                width: 150px;
                height: 6px;
                border-radius: 3px;
                background: rgba(255, 255, 255, 0.3);
                outline: none;
            }

            .volume-slider::-webkit-slider-thumb {
                -webkit-appearance: none;
                width: 20px;
                height: 20px;
                border-radius: 50%;
                background: white;
                cursor: pointer;
                box-shadow: 0 2px 6px rgba(0, 0, 0, 0.3);
            }

            .status {
                margin-top: 20px;
                font-size: 14px;
                opacity: 0.8;
            }

            .comments-section {
                background: rgba(255, 255, 255, 0.1);
                backdrop-filter: blur(10px);
                border-radius: 20px;
                padding: 30px;
                box-shadow: 0 8px 32px rgba(31, 38, 135, 0.37);
                border: 1px solid rgba(255, 255, 255, 0.18);
            }

            .comments-section h2 {
                margin-bottom: 20px;
                text-align: center;
            }

            .form-group {
                margin-bottom: 15px;
            }

            .form-group label {
                display: block;
                margin-bottom: 5px;
                font-weight: bold;
            }

            .form-group input,
            .form-group textarea {
                width: 100%;
                padding: 10px;
                border: 1px solid rgba(255, 255, 255, 0.3);
                border-radius: 8px;
                background: rgba(255, 255, 255, 0.1);
                color: white;
                font-family: inherit;
            }

            .form-group input::placeholder,
            .form-group textarea::placeholder {
                color: rgba(255, 255, 255, 0.7);
            }

            .submit-btn {
                background: rgba(255, 255, 255, 0.2);
                border: 2px solid rgba(255, 255, 255, 0.3);
                border-radius: 8px;
                color: white;
                padding: 12px 24px;
                cursor: pointer;
                transition: all 0.3s ease;
                width: 100%;
                font-size: 16px;
            }

            .submit-btn:hover {
                background: rgba(255, 255, 255, 0.3);
            }

            .comments-list {
                margin-top: 30px;
                max-height: 400px;
                overflow-y: auto;
            }

            .comment-item {
                background: rgba(255, 255, 255, 0.05);
                padding: 15px;
                border-radius: 10px;
                margin-bottom: 15px;
                border-left: 4px solid rgba(255, 255, 255, 0.3);
            }

            .reply-item {
                background: rgba(255, 255, 255, 0.03);
                padding: 10px;
                border-radius: 8px;
                margin: 10px 0 10px 20px;
                border-left: 3px solid rgba(255, 255, 255, 0.2);
                font-size: 0.9em;
            }

            .comment-header {
                display: flex;
                justify-content: space-between;
                align-items: center;
                margin-bottom: 10px;
            }

            .comment-author {
                font-weight: bold;
            }

            .comment-status {
                padding: 4px 8px;
                border-radius: 12px;
                font-size: 12px;
                text-transform: uppercase;
            }

            .status-pending {
                background: rgba(255, 193, 7, 0.3);
                color: #ffc107;
            }

            .status-approved {
                background: rgba(40, 167, 69, 0.3);
                color: #28a745;
            }

            .message {
                padding: 10px;
                margin: 10px 0;
                border-radius: 8px;
                text-align: center;
            }

            .success {
                background: rgba(40, 167, 69, 0.3);
                color: #28a745;
                border: 1px solid rgba(40, 167, 69, 0.5);
            }

            .error {
                background: rgba(220, 53, 69, 0.3);
                color: #dc3545;
                border: 1px solid rgba(220, 53, 69, 0.5);
            }

            .loading { color: #4ecdc4; }
            .playing { color: #95e1d3; }

            .reply-btn, .cancel-reply-btn {
                background: rgba(255, 255, 255, 0.1);
                border: 1px solid rgba(255, 255, 255, 0.2);
                border-radius: 4px;
                color: white;
                padding: 5px 10px;
                cursor: pointer;
                transition: all 0.3s ease;
                font-size: 12px;
                margin-right: 5px;
            }

            .reply-btn:hover, .cancel-reply-btn:hover {
                background: rgba(255, 255, 255, 0.2);
            }

            .reply-form {
                margin-top: 10px;
                padding: 10px;
                background: rgba(255, 255, 255, 0.02);
                border-radius: 8px;
                border: 1px solid rgba(255, 255, 255, 0.1);
            }

            .reply-form .form-group {
                margin-bottom: 10px;
            }

            .reply-form input, .reply-form textarea {
                font-size: 12px;
                padding: 8px;
            }

            @media (max-width: 768px) {
                .main-content {
                    grid-template-columns: 1fr;
                    gap: 30px;
                }
                
                .header h1 {
                    font-size: 2em;
                }
            }
        </style>
    </head>
    <body>
        <div class="container">
            <div class="header">
                <h1>Radio Calico</h1>
                <p>Live Streaming Radio with Community Comments</p>
            </div>
            
            <div class="main-content">
                <div class="radio-player">
                    <h2>Live Radio Stream</h2>
                    
                    <audio id="audioPlayer" preload="none"></audio>
                    
                    <div class="player-controls">
                        <button id="playButton" class="play-button">▶</button>
                        
                        <div class="volume-control">
                            <span>🔊</span>
                            <input type="range" id="volumeSlider" class="volume-slider" min="0" max="100" value="50">
                            <span id="volumeValue">50%</span>
                        </div>
                    </div>
                    
                    <div id="status" class="status">Ready to play</div>
                </div>

                <div class="comments-section">
                    <h2>Leave a Comment</h2>
                    <form id="commentForm">
                        <div class="form-group">
                            <label for="name">Name:</label>
                            <input type="text" id="name" name="name" placeholder="Your name" required>
                        </div>
                        <div class="form-group">
                            <label for="email">Email:</label>
                            <input type="email" id="email" name="email" placeholder="your@email.com" required>
                        </div>
                        <div class="form-group">
                            <label for="comment">Comment:</label>
                            <textarea id="comment" name="comment" rows="4" placeholder="Share your thoughts about the radio..." required></textarea>
                        </div>
                        <button type="submit" class="submit-btn">Submit Comment</button>
                    </form>
                    
                    <div id="message"></div>
                    
                    <div class="comments-list">
                        <h3>Recent Comments</h3>
                        <div id="commentsList">Loading comments...</div>
                    </div>
                </div>
            </div>
        </div>

        <script>
            const audioPlayer = document.getElementById('audioPlayer');
            const playButton = document.getElementById('playButton');
            const volumeSlider = document.getElementById('volumeSlider');
            const volumeValue = document.getElementById('volumeValue');
            const status = document.getElementById('status');
            
            const streamUrl = 'https://d3d4yli4hf5bmh.cloudfront.net/hls/live.m3u8';
            let isPlaying = false;
            let hls;

            function initializePlayer() {
                if (Hls.isSupported()) {
                    hls = new Hls({
                        enableWorker: true,
                        lowLatencyMode: true,
                        backBufferLength: 90
                    });
                    
                    hls.loadSource(streamUrl);
                    hls.attachMedia(audioPlayer);
                    
                    hls.on(Hls.Events.MANIFEST_PARSED, function() {
                        status.textContent = 'Stream loaded successfully';
                        status.className = 'status';
                    });
                    
                    hls.on(Hls.Events.ERROR, function(event, data) {
                        console.error('HLS error:', data);
                        status.textContent = 'Error loading stream: ' + data.details;
                        status.className = 'status error';
                    });
                    
                } else if (audioPlayer.canPlayType('application/vnd.apple.mpegurl')) {
                    audioPlayer.src = streamUrl;
                    status.textContent = 'Using native HLS support';
                } else {
                    status.textContent = 'HLS is not supported in this browser';
                    status.className = 'status error';
                }
            }

            playButton.addEventListener('click', function() {
                if (!isPlaying) {
                    status.textContent = 'Connecting...';
                    status.className = 'status loading';
                    
                    audioPlayer.play().then(() => {
                        isPlaying = true;
                        playButton.textContent = '⏸';
                        status.textContent = 'Playing live stream';
                        status.className = 'status playing';
                    }).catch((error) => {
                        console.error('Play error:', error);
                        status.textContent = 'Failed to start playback';
                        status.className = 'status error';
                    });
                } else {
                    audioPlayer.pause();
                    isPlaying = false;
                    playButton.textContent = '▶';
                    status.textContent = 'Paused';
                    status.className = 'status';
                }
            });

            volumeSlider.addEventListener('input', function() {
                const volume = this.value / 100;
                audioPlayer.volume = volume;
                volumeValue.textContent = this.value + '%';
            });

            audioPlayer.volume = 0.5;

            function renderComment(comment) {
                const repliesHtml = comment.replies && comment.replies.length > 0 
                    ? comment.replies.map(reply => \`
                        <div class="reply-item">
                            <div class="comment-header">
                                <span class="comment-author">\${reply.name}</span>
                                <span class="comment-status status-\${reply.status}">\${reply.status}</span>
                            </div>
                            <p>\${reply.comment}</p>
                            <small>\${new Date(reply.created_at).toLocaleString()}</small>
                        </div>
                    \`).join('')
                    : '';

                return \`
                    <div class="comment-item" data-comment-id="\${comment.id}">
                        <div class="comment-header">
                            <span class="comment-author">\${comment.name}</span>
                            <span class="comment-status status-\${comment.status}">\${comment.status}</span>
                        </div>
                        <p>\${comment.comment}</p>
                        <small>\${new Date(comment.created_at).toLocaleString()}</small>
                        <div style="margin-top: 10px;">
                            <button class="reply-btn" onclick="showReplyForm(\${comment.id})">Reply</button>
                        </div>
                        <div id="reply-form-\${comment.id}" class="reply-form" style="display: none;">
                            <div class="form-group">
                                <input type="text" id="reply-name-\${comment.id}" placeholder="Your name" required>
                            </div>
                            <div class="form-group">
                                <input type="email" id="reply-email-\${comment.id}" placeholder="your@email.com" required>
                            </div>
                            <div class="form-group">
                                <textarea id="reply-comment-\${comment.id}" rows="3" placeholder="Write your reply..." required></textarea>
                            </div>
                            <button class="submit-btn" onclick="submitReply(\${comment.id})" style="width: auto; margin-right: 5px;">Submit Reply</button>
                            <button class="cancel-reply-btn" onclick="hideReplyForm(\${comment.id})">Cancel</button>
                        </div>
                        \${repliesHtml}
                    </div>
                \`;
            }

            async function loadComments() {
                try {
                    const response = await fetch('/api/comments');
                    const data = await response.json();
                    const commentsList = document.getElementById('commentsList');
                    
                    if (data.comments && data.comments.length > 0) {
                        commentsList.innerHTML = data.comments.map(renderComment).join('');
                    } else {
                        commentsList.innerHTML = '<p>No comments yet. Be the first to comment!</p>';
                    }
                } catch (error) {
                    document.getElementById('commentsList').innerHTML = '<p>Error loading comments.</p>';
                }
            }

            function showMessage(text, type) {
                const messageDiv = document.getElementById('message');
                messageDiv.innerHTML = \`<div class="message \${type}">\${text}</div>\`;
                setTimeout(() => messageDiv.innerHTML = '', 5000);
            }

            document.getElementById('commentForm').addEventListener('submit', async (e) => {
                e.preventDefault();
                
                const name = document.getElementById('name').value;
                const email = document.getElementById('email').value;
                const comment = document.getElementById('comment').value;
                
                try {
                    const response = await fetch('/api/comments', {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json',
                        },
                        body: JSON.stringify({ name, email, comment })
                    });
                    
                    const data = await response.json();
                    
                    if (response.ok) {
                        showMessage('Comment submitted for review!', 'success');
                        document.getElementById('commentForm').reset();
                        loadComments();
                    } else {
                        showMessage(\`Error: \${data.error}\`, 'error');
                    }
                } catch (error) {
                    showMessage('Error submitting comment. Please try again.', 'error');
                }
            });

            function showReplyForm(commentId) {
                const replyForm = document.getElementById(\`reply-form-\${commentId}\`);
                replyForm.style.display = 'block';
            }

            function hideReplyForm(commentId) {
                const replyForm = document.getElementById(\`reply-form-\${commentId}\`);
                replyForm.style.display = 'none';
                // Clear form fields
                document.getElementById(\`reply-name-\${commentId}\`).value = '';
                document.getElementById(\`reply-email-\${commentId}\`).value = '';
                document.getElementById(\`reply-comment-\${commentId}\`).value = '';
            }

            async function submitReply(parentId) {
                const name = document.getElementById(\`reply-name-\${parentId}\`).value;
                const email = document.getElementById(\`reply-email-\${parentId}\`).value;
                const comment = document.getElementById(\`reply-comment-\${parentId}\`).value;
                
                if (!name || !email || !comment) {
                    showMessage('Please fill in all fields', 'error');
                    return;
                }
                
                try {
                    const response = await fetch('/api/comments', {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json',
                        },
                        body: JSON.stringify({ name, email, comment, parent_id: parentId })
                    });
                    
                    const data = await response.json();
                    
                    if (response.ok) {
                        showMessage('Reply submitted for review!', 'success');
                        hideReplyForm(parentId);
                        loadComments();
                    } else {
                        showMessage(\`Error: \${data.error}\`, 'error');
                    }
                } catch (error) {
                    showMessage('Error submitting reply. Please try again.', 'error');
                }
            }

            window.addEventListener('load', function() {
                initializePlayer();
                loadComments();
            });
        </script>
    </body>
    </html>
  `);
});

app.get('/api/comments', (req, res) => {
  db.all('SELECT * FROM comments ORDER BY created_at DESC', [], (err, rows) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    
    // Organize comments with their replies
    const commentsMap = new Map();
    const topLevelComments = [];
    
    rows.forEach(comment => {
      comment.replies = [];
      commentsMap.set(comment.id, comment);
      
      if (comment.parent_id === null) {
        topLevelComments.push(comment);
      }
    });
    
    rows.forEach(comment => {
      if (comment.parent_id !== null) {
        const parent = commentsMap.get(comment.parent_id);
        if (parent) {
          parent.replies.push(comment);
        }
      }
    });
    
    res.json({ comments: topLevelComments });
  });
});

app.post('/api/comments', (req, res) => {
  const { name, email, comment, parent_id } = req.body;
  
  if (!name || !email || !comment) {
    return res.status(400).json({ error: 'Name, email, and comment are required' });
  }

  const parentId = parent_id || null;
  
  db.run('INSERT INTO comments (name, email, comment, parent_id) VALUES (?, ?, ?, ?)', 
    [name, email, comment, parentId], function(err) {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    res.json({ 
      id: this.lastID, 
      name, 
      email, 
      comment, 
      parent_id: parentId,
      status: 'pending' 
    });
  });
});

app.patch('/api/comments/:id/approve', (req, res) => {
  const commentId = req.params.id;
  
  db.run('UPDATE comments SET status = ? WHERE id = ?', ['approved', commentId], function(err) {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    if (this.changes === 0) {
      res.status(404).json({ error: 'Comment not found' });
      return;
    }
    res.json({ message: 'Comment approved successfully' });
  });
});

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});

process.on('SIGINT', () => {
  db.close((err) => {
    if (err) {
      console.error(err.message);
    }
    console.log('Database connection closed.');
    process.exit(0);
  });
});