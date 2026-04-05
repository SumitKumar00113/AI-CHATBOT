require("dotenv").config({ path: require("path").join(__dirname, ".env") });
const app=require("./src/app");
const {generateResponse}=require("./src/services/ai.service")

const { createServer}=require("http");
const {Server}=require("socket.io");
const httpServer=createServer(app);
const MAX_HISTORY_MESSAGES = 10;
const REQUEST_COOLDOWN_MS = 2500;

function trimHistory(history) {
    if (history.length <= MAX_HISTORY_MESSAGES) {
        return history;
    }

    return history.slice(history.length - MAX_HISTORY_MESSAGES);
}

const io=new Server(httpServer,{
    cors:{
        origin:"http://localhost:5173"
    }
})

io.on("connection",(socket)=>{
    console.log("connected to Socket.io");
    const chatHistory = [];
    let lastRequestAt = 0;

    socket.on("ai-message",async(data)=>{
    try {
        const message = typeof data === "string" ? data.trim() : "";

        if (!message) {
            socket.emit("ai-message-response", {
                type: "error",
                text: "Please enter a message before sending.",
            });
            return;
        }

        if (Date.now() - lastRequestAt < REQUEST_COOLDOWN_MS) {
            socket.emit("ai-message-response", {
                type: "error",
                text: "Please wait a couple of seconds before sending another message.",
            });
            return;
        }

        lastRequestAt = Date.now();
        console.log("ai-message",data)
        chatHistory.push({role:"user",
            parts:[{text:message}]
        })
        
        const response=await generateResponse(trimHistory(chatHistory));
        chatHistory.push({role:"model",parts:[{text:response}]})
        const recentHistory = trimHistory(chatHistory);
        chatHistory.length = 0;
        chatHistory.push(...recentHistory);
        socket.emit("ai-message-response", {
            type: "success",
            text: response,
        })
    } catch (error) {
        console.error("AI message failed:", error.message);
        socket.emit(
            "ai-message-response",
            {
                type: "error",
                text: error.message || "Backend AI error: check your Gemini API key and backend configuration.",
            }
        );
    }
    })
  
})

httpServer.listen(3000,()=>{
    console.log('listening on :3000')
})
