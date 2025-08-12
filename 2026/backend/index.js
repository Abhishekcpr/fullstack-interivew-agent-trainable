import express from 'express';
import fs from 'fs/promises';
import dotenv from 'dotenv';
import cors from 'cors';
import { ChatGroq } from '@langchain/groq';
import { ConversationChain } from 'langchain/chains';
import { BufferMemory } from 'langchain/memory';

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

const questions = (await fs.readFile('./question.txt', 'utf-8')).split('\n\n');
const assessment = await fs.readFile('./assessment.txt', 'utf-8');

const chat = new ChatGroq({
  apiKey: process.env.GROQ_API_KEY,
  model: 'llama3-70b-8192',
});

const memory = new BufferMemory();
const chain = new ConversationChain({ llm: chat, memory });

let questionIndex = 0;

app.post('/api/next', async (req, res) => {
  const userAnswer = req.body.answer;

  const prompt = `
Candidate's answer: "${userAnswer}"
Assessment guide: ${assessment}
What should be the next or follow-up question?
  `;

  const response = await chain.call({ input: prompt });

  const nextQuestion = questions[questionIndex++] || "Thank you! Interview is complete.";
  res.json({ question: response.response || nextQuestion });
});

app.listen(5000, () => console.log('Server running on http://localhost:5000'));
