import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export async function analyzeProjectSchedule(project: any, tasks: any[]) {
  const prompt = `
    Analyze the following construction project schedule and provide 3 key insights or recommendations.
    Project: ${project.name}
    Status: ${project.status}
    Tasks: ${tasks.map(t => `${t.taskName} (${t.status}, ${t.progress}%)`).join(', ')}
    
    Format the response as a JSON array of strings. Provide the insights in Thai language.
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
      }
    });
    return JSON.parse(response.text || "[]");
  } catch (error) {
    console.error("AI Analysis Error:", error);
    return ["ไม่สามารถวิเคราะห์ข้อมูลได้ในขณะนี้"];
  }
}

export async function analyzeAllProjects(projects: any[]) {
  const prompt = `
    Analyze the following list of construction projects and provide 4-5 high-level management insights or warnings for the Project Manager.
    Identify which projects might need immediate attention based on their status.
    Projects: ${projects.map(p => `${p.name} (Status: ${p.status}, Company: ${p.company})`).join('\n')}
    
    Format the response as a JSON array of strings. Provide insights in Thai language.
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
      }
    });
    return JSON.parse(response.text || "[]");
  } catch (error) {
    console.error("AI Global Analysis Error:", error);
    return ["ไม่สามารถวิเคราะห์ภาพรวมโปรเจกต์ได้ในขณะนี้"];
  }
}
