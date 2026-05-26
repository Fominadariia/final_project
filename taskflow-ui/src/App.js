import React, { useState, useEffect, useCallback } from 'react';

function App() {
  // --- СТАНИ (STATES) ---
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [isRegistering, setIsRegistering] = useState(false);
  const [user, setUser] = useState({ id: null, name: "", email: "", password: "" });
  
  const [activeTab, setActiveTab] = useState("tasks");

  const [tasks, setTasks] = useState([]);
  const [epics, setEpics] = useState([]);
  const [report, setReport] = useState({ total: 0, completed: 0, pending: 0, rate: 0 });

  const [startDate, setStartDate] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1).toISOString().split('T')[0];
  });
  const [endDate, setEndDate] = useState(new Date().toISOString().split('T')[0]);

  // Форма звичайної задачі
  const [text, setText] = useState("");
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [priority, setPriority] = useState("Середній");

  // Форма Проєкту (колишній Епік)
  const [epicTitle, setEpicTitle] = useState("");
  const [epicDesc, setEpicDesc] = useState("");
  const [epicDate, setEpicDate] = useState(new Date().toISOString().split('T')[0]);

  // Динамічний об'єкт для текстів кроків проєкту: { [epicId]: "текст" }
  const [subtaskTexts, setSubtaskTexts] = useState({}); 

  const [tempEditText, setTempEditText] = useState("");

  const urlUsers = "http://localhost:8080/api/users";
  const urlTasks = "http://localhost:8080/api/tasks";
  const urlEpics = "http://localhost:8080/api/epics";

  // --- ЗАВАНТАЖЕННЯ ДАНИХ (ОБГОРНУТО В USECALLBACK) ---
  const fetchTasks = useCallback(() => {
    if (!user.id) return;
    fetch(`${urlTasks}?userId=${user.id}`, { credentials: "include" })
      .then(res => res.json())
      .then(data => setTasks(data.map(t => ({ ...t, isEditing: false }))))
      .catch(err => console.error("Помилка завантаження задач:", err));
  }, [user.id, urlTasks]);

  const fetchEpics = useCallback(() => {
    if (!user.id) return;
    fetch(`${urlEpics}?userId=${user.id}`, { credentials: "include" })
      .then(res => res.json())
      .then(data => setEpics(data))
      .catch(err => console.error("Помилка завантаження проєктів:", err));
  }, [user.id, urlEpics]);

  const fetchReport = useCallback(() => {
    if (!user.id) return;
    fetch(`${urlTasks}/report?userId=${user.id}&startDate=${startDate}&endDate=${endDate}`, { credentials: "include" })
      .then(res => res.json())
      .then(data => setReport(data))
      .catch(err => console.error("Помилка завантаження аналітики:", err));
  }, [user.id, startDate, endDate, urlTasks]);

  useEffect(() => {
    if (isLoggedIn && user.id) {
      fetchTasks();
      fetchEpics();
      fetchReport();
    }
  }, [isLoggedIn, user.id, fetchTasks, fetchEpics, fetchReport]);

  const formatDateDisplay = (dateStr) => {
    if (!dateStr) return "";
    const [year, month, day] = dateStr.split("-");
    return `${day}.${month}.${year}`;
  };

  // Розрахунок міні-статистики для хедера (завдання на сьогодні)
  const todayStr = new Date().toISOString().split('T')[0];
  const todayTasks = tasks.filter(t => t.taskDate === todayStr);
  const todayTotal = todayTasks.length;
  const todayCompleted = todayTasks.filter(t => t.completed).length;

  // --- АВТЕНТИФІКАЦІЯ ---
  const handleLogin = (e) => {
    e.preventDefault();
    fetch(`${urlUsers}/check`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ email: user.email, password: user.password })
    })
      .then(res => {
        if (!res.ok) throw new Error();
        return res.json();
      })
      .then(data => {
        setUser(data);
        setIsLoggedIn(true);
      })
      .catch(() => alert("Невірний email або пароль."));
  };

  const handleRegister = (e) => {
    e.preventDefault();
    fetch(`${urlUsers}/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(user)
    })
    .then(res => {
      if (!res.ok) throw new Error("Email вже зайнятий або помилка сервера");
      return res.json();
    })
    .then(() => {
      alert("Реєстрація успішна! Тепер увійдіть.");
      setIsRegistering(false);
    })
    .catch(err => alert(err.message));
  };

  const handleLogout = () => {
    setIsLoggedIn(false);
    setUser({ id: null, name: "", email: "", password: "" });
    setTasks([]);
    setEpics([]);
  };

  // --- ЛОГІКА ЗВИЧАЙНИХ ЗАДАЧ ---
  const saveTask = () => {
    if (!text.trim()) return;
    const taskData = { 
      title: text, 
      taskDate: date, 
      priority: priority, 
      taskType: "TASK", 
      completed: false,
      user: { id: user.id } 
    };

    fetch(urlTasks, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify(taskData)
    })
    .then(res => {
      if (!res.ok) return res.text().then(t => { throw new Error(t) });
      return res.json();
    })
    .then(() => {
      fetchTasks();
      fetchReport();
      setText("");
    })
    .catch(err => alert("Помилка створення задачі: " + err.message));
  };

  // --- ЛОГІКА КРОКІВ ПРОЄКТУ ---
  const saveSubtask = (epicId) => {
    const subtaskText = subtaskTexts[epicId];
    if (!subtaskText || !subtaskText.trim()) {
      alert("Будь ласка, введіть текст кроку перед додаванням!");
      return;
    }

    const subtaskData = {
      title: subtaskText,
      taskDate: new Date().toISOString().split('T')[0], 
      priority: "Середній",
      taskType: "SUBTASK",
      epicId: epicId,
      user: { id: user.id }
    };

    fetch(urlTasks, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify(subtaskData)
    })
    .then(res => {
      if (!res.ok) return res.text().then(t => { throw new Error(t) });
      return res.json();
    })
    .then(() => {
      fetchTasks();
      fetchEpics(); 
      fetchReport();
      setSubtaskTexts(prev => ({ ...prev, [epicId]: "" })); 
    })
    .catch(err => alert("Помилка при додаванні кроку: " + err.message));
  };

  // --- ОНОВЛЕННЯ СТАТУСУ ВИКОНАННЯ (ЧЕКБОКСИ) ---
  const toggleComplete = (task) => {
    fetch(`${urlTasks}/${task.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ 
        completed: !task.completed 
      })
    })
    .then(res => {
      if (!res.ok) return res.text().then(t => { throw new Error(t) });
      return res.json();
    })
    .then(() => {
      fetchTasks();
      fetchEpics();
      fetchReport();
    })
    .catch(err => alert("Помилка зміни статусу: " + err.message));
  };

  // --- РЕДАГУВАННЯ ТЕКСТУ ЗАДАЧІ ---
  const enableEdit = (task, isSubtask = false) => {
    if (isSubtask) {
      setEpics(prevEpics => prevEpics.map(epic => ({
        ...epic,
        tasks: epic.tasks ? epic.tasks.map(t => t.id === task.id ? { ...t, isEditing: true } : t) : []
      })));
    } else {
      setTasks(tasks.map(t => t.id === task.id ? { ...t, isEditing: true } : { ...t, isEditing: false }));
    }
    setTempEditText(task.title);
  };

  const submitInlineEdit = (task) => {
    if (!tempEditText.trim()) return;
    fetch(`${urlTasks}/${task.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ 
        title: tempEditText
      })
    })
    .then(res => {
      if (!res.ok) return res.text().then(t => { throw new Error(t) });
      return res.json();
    })
    .then(() => {
      fetchTasks();
      fetchEpics();
    })
    .catch(err => alert("Помилка збереження тексту: " + err.message));
  };

  // --- ВИДАЛЕННЯ ЗАДАЧ ---
  const deleteTask = (id) => {
    fetch(`${urlTasks}/${id}`, { method: "DELETE", credentials: "include" })
      .then(() => {
        fetchTasks();
        fetchEpics();
        fetchReport();
      })
      .catch(err => alert("Помилка видалення: " + err.message));
  };

  // --- ЛОГІКА ПРОЄКТІВ ---
  const saveEpic = (e) => {
    e.preventDefault();
    if (!epicTitle.trim()) return;

    fetch(urlEpics, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ 
        title: epicTitle, 
        description: epicDesc, 
        epicDate: epicDate, 
        user: { id: user.id } 
      })
    })
    .then(res => {
      if (!res.ok) throw new Error("Помилка сервера");
      return res.json();
    })
    .then(() => {
      fetchEpics();
      setEpicTitle("");
      setEpicDesc("");
    })
    .catch(err => alert("Помилка створення Проєкту: " + err.message));
  };

  const deleteEpic = (id) => {
    fetch(`${urlEpics}/${id}`, { method: "DELETE", credentials: "include" })
      .then(() => {
        fetchEpics();
        fetchTasks();
        fetchReport();
      })
      .catch(err => alert("Помилка видалення Проєкту: " + err.message));
  };

  const mainTasks = tasks.filter(t => t.taskType !== "SUBTASK");
  const priorityOrder = { "Високий": 1, "Середній": 2, "Низький": 3 };
  
  const groupedTasks = mainTasks.reduce((groups, task) => {
    const d = task.taskDate;
    if (!groups[d]) groups[d] = [];
    groups[d].push(task);
    return groups;
  }, {});
  const sortedDates = Object.keys(groupedTasks).sort();

  if (!isLoggedIn) {
    return (
      <div style={authContainerStyle}>
        <div style={authCardStyle}>
          <h2>{isRegistering ? "Реєстрація" : "Вхід у TaskFlow"}</h2>
          <form onSubmit={isRegistering ? handleRegister : handleLogin}>
            {isRegistering && <input placeholder="Ваше ім'я" style={inputStyle} onChange={e => setUser({...user, name: e.target.value})} required />}
            <input type="email" placeholder="Email" style={inputStyle} onChange={e => setUser({...user, email: e.target.value})} required />
            <input type="password" placeholder="Пароль" style={inputStyle} onChange={e => setUser({...user, password: e.target.value})} required />
            <button type="submit" style={loginBtnStyle}>{isRegistering ? "Зареєструватися" : "Увійти"}</button>
          </form>
          <p onClick={() => setIsRegistering(!isRegistering)} style={linkStyle}>
            {isRegistering ? "Повернутися до входу" : "Немає акаунта? Створити зараз"}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div style={{ padding: "40px", maxWidth: "1000px", margin: "0 auto", fontFamily: "'Segoe UI', sans-serif" }}>
      
      {/* --- СТИЛЬНИЙ ХЕДЕР БЕЗ АВАТАРКИ, З ДАТОЮ ТА МІНІ-ПРОГРЕСОМ НА СЬОГОДНІ --- */}
      <div style={{ 
        display: "flex", 
        justifyContent: "space-between", 
        alignItems: "center", 
        marginBottom: "30px", 
        paddingBottom: "15px", 
        borderBottom: "1px solid #f0f0f0" 
      }}>
        <div>
          <span style={{ fontSize: "12px", fontWeight: "bold", color: "#007bff", textTransform: "uppercase", letterSpacing: "1px" }}>
            📅 {new Date().toLocaleDateString('uk-UA', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
          </span>
          <h1 style={{ margin: "5px 0 0 0", color: "#222", fontSize: "28px" }}>
            Привіт, {user.name} 👋
          </h1>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "20px" }}>
          <div style={{ textAlign: "right", color: "#555", fontSize: "14px" }}>
            <span style={{ display: "block", fontWeight: "600", color: "#28a745" }}>
              🎯 Сьогодні виконано:
            </span>
            <span>{todayCompleted} з {todayTotal} задач</span>
          </div>
          <button onClick={handleLogout} style={{
            color: "#dc3545", 
            border: "1px solid #dc3545", 
            background: "none", 
            padding: "8px 16px", 
            borderRadius: "8px", 
            cursor: "pointer",
            fontSize: "14px",
            fontWeight: "600"
          }}>
            Вийти
          </button>
        </div>
      </div>

      {/* АНАЛІТИКА */}
      <div style={reportContainerStyle}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "15px", flexWrap: "wrap", gap: "10px" }}>
          <h2 style={{ margin: 0, color: "#333", fontSize: "18px" }}>Статистика продуктивності за період 📊</h2>
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <span>З:</span>
            <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} style={fieldStyle} />
            <span>По:</span>
            <input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} style={fieldStyle} />
          </div>
        </div>
        <div style={cardsRowStyle}>
          <div style={cardStyle}>📋 <div><strong>{report.total}</strong><br/><small>Створено</small></div></div>
          <div style={{ ...cardStyle, borderLeft: "5px solid #28a745" }}>✅ <div><strong>{report.completed}</strong><br/><small>Виконано</small></div></div>
          <div style={{ ...cardStyle, borderLeft: "5px solid #ffc107" }}>⏳ <div><strong>{report.pending}</strong><br/><small>В процесі</small></div></div>
          <div style={{ ...cardStyle, borderLeft: "5px solid #17a2b8" }}>📈 <div><strong>{report.rate}%</strong><br/><small>Прогрес</small></div></div>
        </div>
      </div>

      {/* ТАБИ НАВІГАЦІЇ */}
      <div style={{ display: "flex", gap: "10px", marginBottom: "25px", borderBottom: "2px solid #ddd", paddingBottom: "10px" }}>
        <button onClick={() => setActiveTab("tasks")} style={{ ...tabBtnStyle, borderBottom: activeTab === "tasks" ? "3px solid #007bff" : "none", color: activeTab === "tasks" ? "#007bff" : "#555" }}>Мій план 📅</button>
        <button onClick={() => setActiveTab("epics")} style={{ ...tabBtnStyle, borderBottom: activeTab === "epics" ? "3px solid #007bff" : "none", color: activeTab === "epics" ? "#007bff" : "#555" }}>Мої Проєкти 📁</button>
      </div>

      {/* ТАБ 1: ПЛАНУВАЛЬНИК */}
      {activeTab === "tasks" && (
        <div>
          <div style={formPanelStyle}>
            <input type="date" value={date} onChange={e => setDate(e.target.value)} style={fieldStyle} />
            <select value={priority} onChange={e => setPriority(e.target.value)} style={fieldStyle}>
              <option value="Високий">Високий 🔥</option>
              <option value="Середній">Середній ⚡</option>
              <option value="Низький">Низький ☕</option>
            </select>
            <input value={text} onChange={e => setText(e.target.value)} placeholder="Додати окреме завдання..." style={{...fieldStyle, flex: 1}} />
            <button onClick={saveTask} style={{...btnStyle, backgroundColor: "#007bff"}}>Додати</button>
          </div>

          {sortedDates.map(d => (
            <div key={d} style={{marginBottom: "35px"}}>
              <h3 style={{color: "#007bff", marginBottom: "8px"}}>📅 {formatDateDisplay(d)}</h3>
              <div style={tableContainerStyle}>
                <table style={{ width: "100%", borderCollapse: "collapse" }}>
                  <tbody>
                    {groupedTasks[d].sort((a,b) => priorityOrder[a.priority] - priorityOrder[b.priority]).map(t => (
                      <tr key={t.id} style={{ borderBottom: "1px solid #eee" }}>
                        <td style={{width: "40px", textAlign: "center"}}><input type="checkbox" checked={t.completed} onChange={() => toggleComplete(t)} /></td>
                        <td style={{ padding: "12px", flex: 1 }}>
                          {t.isEditing ? (
                            <input value={tempEditText} onChange={e => setTempEditText(e.target.value)} onBlur={() => submitInlineEdit(t)} onKeyDown={e => e.key === 'Enter' && submitInlineEdit(t)} autoFocus style={{width: "90%", padding: "5px"}} />
                          ) : (
                            <span style={{ textDecoration: t.completed ? "line-through" : "none", color: t.completed ? "#aaa" : "#333" }}>{t.title}</span>
                          )}
                        </td>
                        <td style={{width: "100px"}}><span style={{ padding: "3px 8px", borderRadius: "8px", fontSize: "11px", fontWeight: "bold", backgroundColor: t.priority === "Високий" ? "#ffdada" : t.priority === "Середній" ? "#fff3cd" : "#d4edda", color: t.priority === "Високий" ? "#dc3545" : t.priority === "Середній" ? "#856404" : "#155724" }}>{t.priority}</span></td>
                        <td style={{width: "90px", textAlign: "center"}}>
                          <button onClick={() => enableEdit(t, false)} style={actionBtn}>✏️</button>
                          <button onClick={() => deleteTask(t.id)} style={actionBtn}>🗑️</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ТАБ 2: ПРОЄКТИ ТА КРОКИ */}
      {activeTab === "epics" && (
        <div>
          <form onSubmit={saveEpic} style={formPanelStyle}>
            <input type="date" value={epicDate} onChange={e => setEpicDate(e.target.value)} style={fieldStyle} />
            <input value={epicTitle} onChange={e => setEpicTitle(e.target.value)} placeholder="Назва великого проєкту (напр. Курсова робота)..." style={{...fieldStyle, flex: 1}} required />
            <input value={epicDesc} onChange={e => setEpicDesc(e.target.value)} placeholder="Короткий опис проєкту..." style={{...fieldStyle, flex: 1}} />
            <button type="submit" style={{...btnStyle, backgroundColor: "#28a745"}}>Створити Проєкт</button>
          </form>

          <div style={{ display: "grid", gap: "25px", gridTemplateColumns: "1fr" }}>
            {epics.map(epic => {
              const subtasks = epic.tasks || [];
              const totalSub = subtasks.length;
              const completedSub = subtasks.filter(t => t.completed).length;
              const progressPercent = totalSub > 0 ? Math.round((completedSub / totalSub) * 100) : 0;

              return (
                <div key={epic.id} style={epicCardStyle}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                    <div>
                      <h3 style={{ margin: "0 0 5px 0", color: "#155724" }}>📁 {epic.title}</h3>
                      {epic.epicDate && <small style={{color: "#28a745", fontWeight: "bold", display: "block", marginBottom: "5px"}}>📅 Дедлайн проєкту: {formatDateDisplay(epic.epicDate)}</small>}
                      <p style={{ margin: "0 0 15px 0", color: "#666", fontSize: "14px" }}>{epic.description || "Без опису"}</p>
                    </div>
                    <button onClick={() => deleteEpic(epic.id)} style={{ border: "none", background: "none", cursor: "pointer", fontSize: "16px" }}>🗑️</button>
                  </div>

                  {/* Прогрес бар */}
                  <div style={{ marginBottom: "15px" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12px", color: "#555", marginBottom: "5px" }}>
                      <span>Виконано: {completedSub} з {totalSub} кроків проєкту</span>
                      <strong>{progressPercent}%</strong>
                    </div>
                    <div style={{ width: "100%", height: "8px", backgroundColor: "#e9ecef", borderRadius: "4px", overflow: "hidden" }}>
                      <div style={{ width: `${progressPercent}%`, height: "100%", backgroundColor: "#28a745", transition: "width 0.3s" }}></div>
                    </div>
                  </div>

                  {/* Список кроків проєкту */}
                  <div style={{ background: "#fff", padding: "10px", borderRadius: "6px", marginBottom: "15px" }}>
                    {subtasks.length === 0 ? <p style={{ fontSize: "13px", color: "#aaa", margin: "5px" }}>У цьому проєкті ще немає кроків.</p> : (
                      <table style={{ width: "100%", borderCollapse: "collapse" }}>
                        <tbody>
                          {subtasks.map(sub => (
                            <tr key={sub.id} style={{ borderBottom: "1px solid #f1f1f1" }}>
                              <td style={{ width: "30px", textAlign: "center" }}>
                                <input type="checkbox" checked={sub.completed} onChange={() => toggleComplete(sub)} style={{cursor: "pointer"}} />
                              </td>
                              <td style={{ padding: "8px 0", flex: 1 }}>
                                {sub.isEditing ? (
                                  <input value={tempEditText} onChange={e => setTempEditText(e.target.value)} onBlur={() => submitInlineEdit(sub)} onKeyDown={e => e.key === 'Enter' && submitInlineEdit(sub)} autoFocus style={{width: "90%", padding: "3px"}} />
                                ) : (
                                  <span style={{ textDecoration: sub.completed ? "line-through" : "none", color: sub.completed ? "#aaa" : "#333", fontSize: "14px" }}>{sub.title}</span>
                                )}
                              </td>
                              <td style={{ width: "80px", textAlign: "right" }}>
                                <button onClick={() => enableEdit(sub, true)} style={{border: "none", background: "none", cursor: "pointer", marginRight: "5px"}}>✏️</button>
                                <button onClick={() => deleteTask(sub.id)} style={{ border: "none", background: "none", cursor: "pointer" }}>🗑️</button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    )}
                  </div>

                  {/* Форма додавання підзадачі */}
                  <div style={{ display: "flex", gap: "10px" }}>
                    <input 
                      value={subtaskTexts[epic.id] || ""} 
                      onChange={e => {
                        const val = e.target.value;
                        setSubtaskTexts(prev => ({ ...prev, [epic.id]: val }));
                      }} 
                      placeholder="Додати крок проєкту..." 
                      style={{ ...fieldStyle, flex: 1, padding: "6px 12px", fontSize: "13px" }} 
                    />
                    <button onClick={() => saveSubtask(epic.id)} style={{ ...btnStyle, backgroundColor: "#155724", padding: "6px 15px", fontSize: "13px" }}>+ Крок</button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

// --- СТИЛІ ІНТЕРФЕЙСУ ---
const authContainerStyle = { display: "flex", justifyContent: "center", alignItems: "center", height: "100vh", backgroundColor: "#f0f2f5" };
const authCardStyle = { backgroundColor: "white", padding: "40px", borderRadius: "15px", boxShadow: "0 8px 30px rgba(0,0,0,0.1)", width: "360px", textAlign: "center" };
const inputStyle = { width: "100%", padding: "12px", marginBottom: "15px", borderRadius: "8px", border: "1px solid #ddd", boxSizing: "border-box" };
const loginBtnStyle = { width: "100%", padding: "12px", backgroundColor: "#007bff", color: "white", border: "none", borderRadius: "8px", fontWeight: "bold", cursor: "pointer", fontSize: "16px" };
const btnStyle = { padding: "10px 18px", color: "white", border: "none", borderRadius: "8px", fontWeight: "bold", cursor: "pointer" };
const logoutBtnStyle = { color: "#dc3545", border: "1px solid #dc3545", background: "none", padding: "8px 16px", borderRadius: "8px", cursor: "pointer", fontSize: "14px", fontWeight: "600" };
const formPanelStyle = { display: "flex", gap: "10px", marginBottom: "30px", padding: "15px", background: "#fff", borderRadius: "10px", boxShadow: "0 2px 8px rgba(0,0,0,0.1)", alignItems: "center" };
const fieldStyle = { padding: "10px", borderRadius: "8px", border: "1px solid #ddd" };
const tableContainerStyle = { background: "white", borderRadius: "10px", boxShadow: "0 2px 8px rgba(0,0,0,0.1)" };
const actionBtn = { border: "none", background: "none", cursor: "pointer", fontSize: "16px", marginLeft: "10px" };
const linkStyle = { cursor: "pointer", color: "#0056b3", marginTop: "15px", fontWeight: "bold", display: "block" };

const reportContainerStyle = { marginBottom: "30px", padding: "20px", background: "#fff", borderRadius: "10px", boxShadow: "0 2px 8px rgba(0,0,0,0.1)", boxSizing: "border-box" };
const cardsRowStyle = { display: "flex", gap: "20px", justifyContent: "space-between", flexWrap: "wrap" };
const cardStyle = { flex: "1 1 180px", minWidth: "150px", display: "flex", alignItems: "center", gap: "15px", background: "#f8f9fa", padding: "15px", borderRadius: "8px", borderLeft: "5px solid #007bff", boxSizing: "border-box" };

const tabBtnStyle = { padding: "10px 20px", background: "none", border: "none", fontSize: "16px", fontWeight: "bold", cursor: "pointer", transition: "0.2s" };
const epicCardStyle = { background: "#e8f5e9", padding: "20px", borderRadius: "12px", border: "1px solid #c8e6c9", boxShadow: "0 3px 10px rgba(0,0,0,0.05)", boxSizing: "border-box" };

export default App;