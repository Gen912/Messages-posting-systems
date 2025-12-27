import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';

const ChannelPage = ({ user, setUser }) => {
    const [channels, setChannels] = useState([]);
    const [channelName, setChannelName] = useState("");
    const [selectedChannel, setSelectedChannel] = useState(null);
    const [messages, setMessages] = useState([]);
    const [messageText, setMessageText] = useState("");
    const [messageImage, setMessageImage] = useState(null);
    const [replies, setReplies] = useState({});
    const [replyText, setReplyText] = useState("");
    const [replyImage, setReplyImage] = useState(null);

    const navigate = useNavigate();

    useEffect(() => {
        fetchChannels();
    }, []);

    const fetchChannels = async () => {
        const res = await axios.get("/channels");
        setChannels(res.data);
    };

    const createChannel = async () => {
        if (!channelName) return;
        await axios.post("/channels", { name: channelName });
        setChannelName("");
        fetchChannels();
    };

    const selectChannel = async (channel) => {
        setSelectedChannel(channel);
        const res = await axios.get(`/messages/${channel._id}`);
        setMessages(res.data);
        setReplies({});
    };

    const encodeImage = (file, callback) => {
        const reader = new FileReader();
        reader.onloadend = () => callback(reader.result);
        reader.readAsDataURL(file);
    };

    const postMessage = () => {
        if (!messageText) return;

        const sendMessage = async (imageData) => {
            await axios.post("/messages", {
                channelId: selectedChannel._id,
                text: messageText,
                imageUrl: imageData || null,
                user: {
                    name: user.name,
                    id: user._id
                }
            });
            setMessageText("");
            setMessageImage(null);
            selectChannel(selectedChannel); // refresh messages
        };

        if (messageImage) {
            encodeImage(messageImage, sendMessage);
        } else {
            sendMessage(null);
        }
    };

    const fetchReplies = async (messageId) => {
        const res = await axios.get(`/replies/${messageId}`);
        setReplies((prev) => ({ ...prev, [messageId]: res.data }));
    };

    const postReply = (messageId, parentId = null, text, imageData) => {
        axios.post("/replies", {
            messageId,
            text,
            imageUrl: imageData || null,
            user: {
                name: user.name,
                id: user._id
            },
            parentId
        }).then(() => {
            fetchReplies(messageId);
        });
    };


    const voteReply = async (replyId, type) => {
        await axios.post(`/replies/vote/${replyId}`, {
            type,
            userId: user._id
        });
        if (selectedChannel) selectChannel(selectedChannel); // refresh data
    };

    const handleLogout = () => {
        setUser(null);
        navigate("/login");
    };

    const handleAdminDelete = async (type, id, rev) => {
        if (!window.confirm(`Are you sure you want to delete this ${type}?`)) return;
        try {
            await axios.delete(`/admin/${type}/${id}`, {
                data: {
                    rev,
                    user: { role: user.role }
                }
            });
            if (type === "channels") fetchChannels();
            if (type === "messages" && selectedChannel) selectChannel(selectedChannel);
            if (type === "replies" && selectedChannel) selectChannel(selectedChannel);
        } catch (err) {
            alert("Delete failed: " + err.response?.data?.error || err.message);
        }
    };

    const ReplyBox = ({ onSubmit }) => {
        const [text, setText] = useState("");
        const [image, setImage] = useState(null);

        const handleSend = () => {
            if (text.trim() === "") return;
            onSubmit(text, image);
            setText("");
            setImage(null);
        };

        return (
            <div>
            <textarea
                rows={2}
                placeholder="Reply..."
                value={text}
                onChange={(e) => setText(e.target.value)}
            />
                <input type="file" accept="image/*" onChange={(e) => setImage(e.target.files[0])} />
                <button onClick={handleSend}>Reply</button>
            </div>
        );
    };


    const renderReplyThread = (allReplies, parentId = null, depth = 0, messageId) => {
        return allReplies
            .filter(r => r.parentId === parentId)
            .map(r => (
                <div key={r._id} style={{ marginLeft: depth * 20 + "px", borderLeft: "2px solid #ccc", paddingLeft: "10px", marginTop: "5px" }}>
                    <strong>{r.user?.name || "Anonymous"}</strong>: {r.text}
                    {r.imageUrl && <div><img src={r.imageUrl} alt="reply-img" width="150" /></div>}

                    <div>
                        👍 {r.votes?.up || 0} &nbsp;&nbsp; 👎 {r.votes?.down || 0}
                        <button onClick={() => voteReply(r._id, "up")}>👍</button>
                        <button onClick={() => voteReply(r._id, "down")}>👎</button>
                    </div>

                    <ReplyBox
                        onSubmit={(text, image) => {
                            const send = (imageData) => postReply(messageId, r._id, text, imageData);
                            if (image) encodeImage(image, send);
                            else send(null);
                        }}
                    />

                    {renderReplyThread(allReplies, r._id, depth + 1, messageId)}
                </div>
            ));
    };



    return (
        <div style={{ padding: "20px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <h2>Welcome, {user.name} ({user.level})</h2>
                <button onClick={handleLogout}>Logout</button>
            </div>

            {user.role === "admin" && (
                <div style={{ marginTop: "10px" }}>
                    <button onClick={() => navigate("/admin/users")}>Manage Users</button>
                </div>
            )}

            {user && (
                <div style={{ marginTop: "10px" }}>
                    <button onClick={() => navigate("/search")}>Search</button>
                </div>
            )}

            <h3>Create or Select a Channel</h3>
            <input
                value={channelName}
                onChange={(e) => setChannelName(e.target.value)}
                placeholder="New channel name"
            />
            <button onClick={createChannel}>Create</button>
            <ul>
                {channels.map(ch => (
                    <li key={ch._id}>
                        <button onClick={() => selectChannel(ch)}>{ch.name}</button>
                        {user.role === "admin" && (
                            <button
                                style={{ marginLeft: 10, color: "red" }}
                                onClick={() => handleAdminDelete("channels", ch._id, ch._rev)}
                            >
                                Delete
                            </button>
                        )}
                    </li>
                ))}
            </ul>

            {selectedChannel && (
                <>
                    <hr />
                    <h3>Messages in: {selectedChannel.name}</h3>
                    <textarea
                        rows={3}
                        placeholder="Ask a programming question..."
                        value={messageText}
                        onChange={(e) => setMessageText(e.target.value)}
                    />
                    <input type="file" accept="image/*" onChange={(e) => setMessageImage(e.target.files[0])} />
                    <button onClick={postMessage}>Post Message</button>

                    <ul>
                        {messages.map(msg => (
                            <li key={msg._id} style={{ marginTop: "15px", border: "1px solid #ccc", padding: "10px" }}>
                                <strong>{msg.user?.name || "Anonymous"}</strong>
                                <p>{msg.text}</p>
                                {msg.imageUrl && <img src={msg.imageUrl} alt="screenshot" width="200" />}
                                {user.role === "admin" && (
                                    <button
                                        style={{ color: "red" }}
                                        onClick={() => handleAdminDelete("messages", msg._id, msg._rev)}
                                    >
                                        Delete Message
                                    </button>
                                )}
                                <div>
                                    <button onClick={() => fetchReplies(msg._id)}>View Replies</button>
                                    <div>
                                        {renderReplyThread(replies[msg._id] || [], null, 0, msg._id)}
                                    </div>
                                    <textarea
                                        rows={2}
                                        placeholder="Reply..."
                                        value={replyText}
                                        onChange={(e) => setReplyText(e.target.value)}
                                    />
                                    <input type="file" accept="image/*" onChange={(e) => setReplyImage(e.target.files[0])} />
                                    <button onClick={() => postReply(msg._id)}>Reply</button>
                                </div>
                            </li>
                        ))}
                    </ul>
                </>
            )}
        </div>
    );
};

export default ChannelPage;
