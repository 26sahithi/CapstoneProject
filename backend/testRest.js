const axios = require('axios');
const dotenv = require('dotenv');
dotenv.config();

async function run() {
  const apiKey = process.env.GEMINI_API_KEY;
  const url = "https://generativelanguage.googleapis.com/v1beta/models?key=" + apiKey;
  
  try {
    const res = await axios.get(url);
    console.log("Success:", res.data.models.map(m => m.name));
  } catch(e) {
    if (e.response) {
      console.error("Error from API:", e.response.status, e.response.data);
    } else {
      console.error("Other error:", e.message);
    }
  }
}
run();
