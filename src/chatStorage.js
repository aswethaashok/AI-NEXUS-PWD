import { scopedDatabase } from "./workspaceScope";

const DB_NAME = "AINexusDatabase";
const DB_VERSION = 2;

const OLD_STORE = "chatHistory";
const CONVERSATION_STORE = "conversations";

const LEGACY_CONVERSATION_ID = "legacy-main-chat";

function openDatabase() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(scopedDatabase(DB_NAME), DB_VERSION);

    request.onupgradeneeded = () => {
      const database = request.result;

      if (!database.objectStoreNames.contains(OLD_STORE)) {
        database.createObjectStore(OLD_STORE, {
          keyPath: "id"
        });
      }

      if (!database.objectStoreNames.contains(CONVERSATION_STORE)) {
        const store = database.createObjectStore(CONVERSATION_STORE, {
          keyPath: "id"
        });

        store.createIndex("updatedAt", "updatedAt");
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function getTitle(messages) {
  const firstUserMessage = messages.find(
    (message) => message.role === "user"
  );

  if (!firstUserMessage) return "New Chat";

  const title = firstUserMessage.content.trim();

  return title.length > 35
    ? title.slice(0, 35) + "..."
    : title;
}

// Migrate the existing single chat without deleting it.
async function migrateOldChat(database) {
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(
      [OLD_STORE, CONVERSATION_STORE],
      "readwrite"
    );

    const oldStore = transaction.objectStore(OLD_STORE);
    const conversationStore = transaction.objectStore(
      CONVERSATION_STORE
    );

    const oldRequest = oldStore.get("main-chat");

    oldRequest.onsuccess = () => {
      const oldChat = oldRequest.result;

      if (!oldChat || !oldChat.messages?.length) return;

      const existingRequest = conversationStore.get(
        LEGACY_CONVERSATION_ID
      );

      existingRequest.onsuccess = () => {
        if (existingRequest.result) return;

        conversationStore.put({
          id: LEGACY_CONVERSATION_ID,
          title: getTitle(oldChat.messages),
          messages: oldChat.messages,
          createdAt: oldChat.updatedAt || Date.now(),
          updatedAt: oldChat.updatedAt || Date.now()
        });
      };
    };

    transaction.oncomplete = () => resolve(true);
    transaction.onerror = () => reject(transaction.error);
    transaction.onabort = () => reject(transaction.error);
  });
}

async function openReadyDatabase() {
  const database = await openDatabase();

  try {
    await migrateOldChat(database);
    return database;
  } catch (error) {
    database.close();
    throw error;
  }
}

export async function createConversation() {
  const database = await openReadyDatabase();

  const conversation = {
    id: crypto.randomUUID(),
    title: "New Chat",
    messages: [],
    createdAt: Date.now(),
    updatedAt: Date.now()
  };

  return new Promise((resolve, reject) => {
    const transaction = database.transaction(
      CONVERSATION_STORE,
      "readwrite"
    );

    transaction.objectStore(CONVERSATION_STORE).add(conversation);

    transaction.oncomplete = () => {
      database.close();
      resolve(conversation);
    };

    transaction.onerror = () => {
      database.close();
      reject(transaction.error);
    };
  });
}

export async function getAllConversations() {
  const database = await openReadyDatabase();

  return new Promise((resolve, reject) => {
    const transaction = database.transaction(
      CONVERSATION_STORE,
      "readonly"
    );

    const request = transaction
      .objectStore(CONVERSATION_STORE)
      .getAll();

    request.onsuccess = () => {
      const conversations = request.result.sort(
        (a, b) => b.updatedAt - a.updatedAt
      );

      resolve(conversations);
    };

    transaction.oncomplete = () => database.close();

    transaction.onerror = () => {
      database.close();
      reject(transaction.error);
    };
  });
}

export async function getConversation(id) {
  const database = await openReadyDatabase();

  return new Promise((resolve, reject) => {
    const transaction = database.transaction(
      CONVERSATION_STORE,
      "readonly"
    );

    const request = transaction
      .objectStore(CONVERSATION_STORE)
      .get(id);

    request.onsuccess = () => resolve(request.result || null);

    transaction.oncomplete = () => database.close();

    transaction.onerror = () => {
      database.close();
      reject(transaction.error);
    };
  });
}

export async function saveConversation(id, messages) {
  const database = await openReadyDatabase();

  return new Promise((resolve, reject) => {
    const transaction = database.transaction(
      CONVERSATION_STORE,
      "readwrite"
    );

    const store = transaction.objectStore(CONVERSATION_STORE);
    const request = store.get(id);

    request.onsuccess = () => {
      const existing = request.result;

      if (!existing) return;

      store.put({
        ...existing,
        title:
          existing.title === "New Chat"
            ? getTitle(messages)
            : existing.title,
        messages,
        updatedAt: Date.now()
      });
    };

    transaction.oncomplete = () => {
      database.close();
      resolve(true);
    };

    transaction.onerror = () => {
      database.close();
      reject(transaction.error);
    };
  });
}

export async function renameConversation(id, newTitle) {
  const database = await openReadyDatabase();

  return new Promise((resolve, reject) => {
    const transaction = database.transaction(
      CONVERSATION_STORE,
      "readwrite"
    );

    const store = transaction.objectStore(CONVERSATION_STORE);
    const request = store.get(id);

    request.onsuccess = () => {
      if (!request.result) return;

      store.put({
        ...request.result,
        title: newTitle.trim() || "New Chat",
        updatedAt: Date.now()
      });
    };

    transaction.oncomplete = () => {
      database.close();
      resolve(true);
    };

    transaction.onerror = () => {
      database.close();
      reject(transaction.error);
    };
  });
}

export async function deleteConversation(id) {
  const database = await openReadyDatabase();

  return new Promise((resolve, reject) => {
    const transaction = database.transaction(
      CONVERSATION_STORE,
      "readwrite"
    );

    transaction.objectStore(CONVERSATION_STORE).delete(id);

    transaction.oncomplete = () => {
      database.close();
      resolve(true);
    };

    transaction.onerror = () => {
      database.close();
      reject(transaction.error);
    };
  });
}

export async function searchConversations(query) {
  const conversations = await getAllConversations();
  const searchText = query.trim().toLowerCase();

  if (!searchText) return conversations;

  return conversations.filter((conversation) => {
    const titleMatches = conversation.title
      .toLowerCase()
      .includes(searchText);

    const messageMatches = conversation.messages.some((message) =>
      message.content.toLowerCase().includes(searchText)
    );

    return titleMatches || messageMatches;
  });
}

// Backward compatibility with the old Chatbot.jsx.
// These will be removed after the new interface is connected.
export async function saveMessages(messages) {
  const database = await openDatabase();

  return new Promise((resolve, reject) => {
    const transaction = database.transaction(OLD_STORE, "readwrite");

    transaction.objectStore(OLD_STORE).put({
      id: "main-chat",
      messages,
      updatedAt: Date.now()
    });

    transaction.oncomplete = () => {
      database.close();
      resolve(true);
    };

    transaction.onerror = () => {
      database.close();
      reject(transaction.error);
    };
  });
}

export async function loadMessages() {
  const database = await openDatabase();

  return new Promise((resolve, reject) => {
    const transaction = database.transaction(OLD_STORE, "readonly");
    const request = transaction
      .objectStore(OLD_STORE)
      .get("main-chat");

    request.onsuccess = () => {
      resolve(request.result?.messages || []);
    };

    transaction.oncomplete = () => database.close();

    transaction.onerror = () => {
      database.close();
      reject(transaction.error);
    };
  });
}
