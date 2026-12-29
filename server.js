const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');

const app = express();
app.use(cors());
app.use(express.json());

let users = [];
let posts = [];
let comments = [];
let nextUserId = 1;
let nextPostId = 1;
let nextCommentId = 1;

app.get('/', (req, res) => {
  res.json({ status: 'ok', message: 'Facebook Pro API يعمل!' });
});

app.post('/api/register', async (req, res) => {
  const { phone, password, name } = req.body;
  if (!phone || !password || !name) return res.status(400).json({ error: 'بيانات ناقصة' });
  if (users.find(u => u.phone === phone)) return res.status(400).json({ error: 'رقم الهاتف مسجل مسبقاً' });
  const hash = await bcrypt.hash(password, 10);
  const user = { id: nextUserId++, phone, password: hash, name };
  users.push(user);
  res.json({ id: user.id, name: user.name });
});

app.post('/api/login', async (req, res) => {
  const { phone, password } = req.body;
  const user = users.find(u => u.phone === phone);
  if (!user) return res.status(401).json({ error: 'بيانات خاطئة' });
  const ok = await bcrypt.compare(password, user.password);
  if (!ok) return res.status(401).json({ error: 'بيانات خاطئة' });
  res.json({ id: user.id, name: user.name, phone: user.phone });
});

app.get('/api/posts', (req, res) => {
  const result = posts.map(p => ({
    ...p,
    likes: p.likes.length,
    commentsCount: comments.filter(c => c.postId === p.id).length,
    userName: users.find(u => u.id === p.userId)?.name || 'مستخدم'
  }));
  res.json(result.reverse());
});

app.post('/api/posts', (req, res) => {
  const { userId, content } = req.body;
  if (!userId || !content) return res.status(400).json({ error: 'ناقص' });
  const post = { id: nextPostId++, userId, content, time: new Date().toISOString(), likes: [] };
  posts.push(post);
  res.json(post);
});

app.post('/api/likes/:postId', (req, res) => {
  const { userId } = req.body;
  const post = posts.find(p => p.id == req.params.postId);
  if (!post) return res.status(404).json({ error: 'غير موجود' });
  const idx = post.likes.indexOf(userId);
  if (idx >= 0) post.likes.splice(idx, 1);
  else post.likes.push(userId);
  res.json({ likes: post.likes.length });
});

app.post('/api/comments', (req, res) => {
  const { postId, userId, content } = req.body;
  if (!postId || !userId || !content) return res.status(400).json({ error: 'ناقص' });
  const comment = { id: nextCommentId++, postId, userId, content };
  comments.push(comment);
  res.json(comment);
});

app.get('/api/comments/:postId', (req, res) => {
  const list = comments.filter(c => c.postId == req.params.postId)
    .map(c => ({ ...c, userName: users.find(u => u.id === c.userId)?.name || 'مستخدم' }));
  res.json(list);
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log('Facebook Pro API → ' + PORT));
