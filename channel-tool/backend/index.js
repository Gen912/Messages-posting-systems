const express = require("express");
const cors = require("cors");
const bcrypt = require("bcryptjs");
const nano = require("nano")(process.env.COUCHDB_URL || "http://admin:admin@localhost:5984");

const app = express();
app.use(cors());
app.use(express.json());

const REQUIRED_DBS = ["channels", "messages", "replies", "users"];

const init = async () => {
    const existingDbs = await nano.db.list();

    for (const dbName of REQUIRED_DBS) {
        if (!existingDbs.includes(dbName)) {
            await nano.db.create(dbName);
            console.log(`Created database: ${dbName}`);
        } else {
            console.log(`Database already exists: ${dbName}`);
        }
    }

    const channelsDb = nano.db.use("channels");
    const messagesDb = nano.db.use("messages");
    const repliesDb = nano.db.use("replies");
    const usersDb = nano.db.use("users");

    // Admin check middleware
    const isAdmin = (req, res, next) => {
        const user = req.body.user;
        if (!user || user.role !== "admin") {
            return res.status(403).json({ error: "Forbidden: Admins only" });
        }
        next();
    };

    // Get all users (admin only)
    app.get("/users", async (req, res) => {
        const result = await usersDb.list({ include_docs: true });
        res.json(result.rows.map(r => r.doc));
    });

    // Channel routes
    app.get("/channels", async (req, res) => {
        const result = await channelsDb.list({ include_docs: true });
        res.json(result.rows.map(row => row.doc));
    });

    app.post("/channels", async (req, res) => {
        const { name } = req.body;
        const response = await channelsDb.insert({ name });
        res.json(response);
    });

    // Message routes
    app.get("/messages/:channelId", async (req, res) => {
        const { channelId } = req.params;
        const result = await messagesDb.find({ selector: { channelId } });
        res.json(result.docs);
    });

    app.post("/messages", async (req, res) => {
        const { channelId, text, imageUrl, user } = req.body;
        const response = await messagesDb.insert({ channelId, text, imageUrl, user });
        res.json(response);
    });

    // Reply routes
    app.get("/replies/:messageId", async (req, res) => {
        const { messageId } = req.params;
        const result = await repliesDb.find({ selector: { messageId } });
        res.json(result.docs);
    });

    app.post("/replies", async (req, res) => {
        const { messageId, text, imageUrl, user, parentId = null } = req.body;
        const response = await repliesDb.insert({ messageId, text, imageUrl, user, parentId, votes: { up: 0, down: 0 } });
        res.json(response);
    });

    app.post("/replies/vote/:id", async (req, res) => {
        const { type, userId } = req.body; // type: "up" or "down"

        if (!["up", "down"].includes(type)) {
            return res.status(400).json({ error: "Invalid vote type" });
        }

        const reply = await repliesDb.get(req.params.id);

        // Init if missing
        reply.votes = reply.votes || { up: 0, down: 0 };
        reply.voters = reply.voters || {};

        const previous = reply.voters[userId];

        // Remove previous vote
        if (previous === "up") reply.votes.up--;
        if (previous === "down") reply.votes.down--;

        // Toggle: If clicked again, remove vote
        if (previous === type) {
            delete reply.voters[userId];
        } else {
            // Set new vote
            reply.voters[userId] = type;
            reply.votes[type]++;
        }

        const response = await repliesDb.insert(reply);
        res.json(response);
    });

    // Auth routes
    app.post("/auth/signup", async (req, res) => {
        const { username, password, name, level = "beginner" } = req.body;

        const existing = await usersDb.find({ selector: { username } });
        if (existing.docs.length > 0) {
            return res.status(400).json({ error: "Username already exists" });
        }

        const hashedPassword = await bcrypt.hash(password, 10);
        const role = username === "admin" ? "admin" : "user";

        const validLevels = ["beginner", "intermediate", "expert"];
        const userLevel = validLevels.includes(level) ? level : "beginner";

        const user = {
            username,
            name,
            password: hashedPassword,
            role,
            level: userLevel
        };

        const response = await usersDb.insert(user);

        res.json({
            _id: response.id,
            username,
            name,
            role,
            level: userLevel
        });
    });

    app.post("/auth/login", async (req, res) => {
        const { username, password } = req.body;

        const result = await usersDb.find({ selector: { username } });
        if (result.docs.length === 0) return res.status(401).json({ error: "Invalid username or password" });

        const user = result.docs[0];
        const isValid = await bcrypt.compare(password, user.password);
        if (!isValid) return res.status(401).json({ error: "Invalid credentials" });

        res.json({
            _id: user._id,
            username: user.username,
            name: user.name,
            role: user.role
        });
    });

    // Admin delete routes
    app.delete("/admin/users/:id", isAdmin, async (req, res) => {
        const { rev } = req.body;
        const result = await usersDb.destroy(req.params.id, rev);
        res.json(result);
    });

    app.delete("/admin/channels/:id", isAdmin, async (req, res) => {
        const { rev } = req.body;
        const result = await channelsDb.destroy(req.params.id, rev);
        res.json(result);
    });

    app.delete("/admin/messages/:id", isAdmin, async (req, res) => {
        const { rev } = req.body;
        const result = await messagesDb.destroy(req.params.id, rev);
        res.json(result);
    });

    app.delete("/admin/replies/:id", isAdmin, async (req, res) => {
        const { rev } = req.body;
        const result = await repliesDb.destroy(req.params.id, rev);
        res.json(result);
    });

    //Search by string
    app.get("/search/content", async (req, res) => {
        const { q } = req.query;
        const messagesDb = nano.db.use("messages");
        const repliesDb = nano.db.use("replies");

        const [messages, replies] = await Promise.all([
            messagesDb.find({ selector: { text: { "$regex": `(?i).*${q}.*` } } }),
            repliesDb.find({ selector: { text: { "$regex": `(?i).*${q}.*` } } })
        ]);

        res.json({ messages: messages.docs, replies: replies.docs });
    });

    //Search by ID/name
    app.get("/search/by-user", async (req, res) => {
        const { username } = req.query;
        const messagesDb = nano.db.use("messages");
        const repliesDb = nano.db.use("replies");

        const [messages, replies] = await Promise.all([
            messagesDb.find({ selector: { "user.name": username } }),
            repliesDb.find({ selector: { "user.name": username } })
        ]);

        res.json({ messages: messages.docs, replies: replies.docs });
    });

    app.get("/search/user-post-stats", async (req, res) => {
        const messagesDb = nano.db.use("messages");
        const repliesDb = nano.db.use("replies");

        const [msgDocs, repDocs] = await Promise.all([
            messagesDb.list({ include_docs: true }),
            repliesDb.list({ include_docs: true })
        ]);

        const countByUser = {};

        for (const doc of [...msgDocs.rows, ...repDocs.rows]) {
            const name = doc.doc.user?.name || "Anonymous";
            countByUser[name] = (countByUser[name] || 0) + 1;
        }

        const sorted = Object.entries(countByUser).sort((a, b) => b[1] - a[1]);

        res.json({
            most: sorted[0],
            least: sorted[sorted.length - 1]
        });
    });

    app.get("/search/top-voted", async (req, res) => {
        const messagesDb = nano.db.use("messages");
        const repliesDb = nano.db.use("replies");

        const [msgDocs, repDocs] = await Promise.all([
            messagesDb.list({ include_docs: true }),
            repliesDb.list({ include_docs: true })
        ]);

        const all = [...msgDocs.rows.map(r => r.doc), ...repDocs.rows.map(r => r.doc)];

        all.forEach(item => {
            item.totalVotes = (item.votes?.up || 0) - (item.votes?.down || 0);
        });

        const sorted = all.sort((a, b) => b.totalVotes - a.totalVotes);

        res.json({
            highest: sorted[0],
            lowest: sorted[sorted.length - 1]
        });
    });


    app.listen(5000, () => console.log("Backend running on http://localhost:5000"));
};

init().catch(err => {
    console.error("Error during DB init:", err);
    process.exit(1);
});
