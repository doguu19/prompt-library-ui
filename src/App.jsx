import React, { useState, useEffect } from 'react';
import axios from 'axios';

function App() {
  const [categories, setCategories] = useState([]);
  const [prompts, setPrompts] = useState([]);
  const [selectedPrompt, setSelectedPrompt] = useState(null);
  const [userInput, setUserInput] = useState('');
  const [aiResponse, setAiResponse] = useState('');
  const [loading, setLoading] = useState(false);

  // Durum filtreleme state'i
  const [statusFilter, setStatusFilter] = useState('ALL');

  // Favoriler ve Form İçin State'ler
  const [favorites, setFavorites] = useState([]);
  const [activeTab, setActiveTab] = useState('playground'); // 'playground' veya 'create'
  const [newPromptTitle, setNewPromptTitle] = useState('');
  const [newPromptContent, setNewPromptContent] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState('');

  // 1. Sayfa açıldığında backend'den gerçek kategorileri ve favorileri çekiyoruz
  useEffect(() => {
    // Kategorileri getir
    axios.get('http://localhost:8080/api/categories')
        .then(res => {
          setCategories(res.data);
          if(res.data.length > 0) setSelectedCategoryId(res.data[0].id);
        })
        .catch(err => {
          console.error("Kategoriler yüklenemedi:", err);
          setCategories([
            { id: 1, name: 'Yazılım & Kodlama' },
            { id: 2, name: 'Pazarlama & Sosyal Medya' },
            { id: 3, name: 'Yaratıcı Yazarlık' }
          ]);
          setSelectedCategoryId(1);
        });

    // Favorileri getir (Backend'deki Favorite entity yapısına uygun olarak prompt id'lerini alıyoruz)
    axios.get('http://localhost:8080/api/favorites?userId=1')
        .then(res => {
          setFavorites(res.data.map(f => Number(f.prompt?.id || f.promptId)));
        })
        .catch(err => {
          console.error("Favoriler getirilemedi, yerel moda geçiliyor.");
          setFavorites([55]);
        });
  }, []);

  // 2. Kategori seçildiğinde promptları çek
  const handleCategorySelect = (categoryId) => {
    setSelectedPrompt(null);
    setPrompts([]);
    setAiResponse('');
    setActiveTab('playground');

    axios.get('http://localhost:8080/api/prompts')
        .then(res => {
          const filteredPrompts = res.data.filter(p => {
            const pCatId = p.category?.id || p.categoryId;
            return Number(pCatId) === Number(categoryId);
          });

          if (filteredPrompts.length > 0) {
            setPrompts(filteredPrompts);
          } else {
            triggerFallback(categoryId);
          }
        })
        .catch(err => {
          console.error("Promptlar yüklenemedi, test moduna geçiliyor:", err);
          triggerFallback(categoryId);
        });
  };

  // Mock/Test verisi üreten yardımcı fonksiyon
  const triggerFallback = (categoryId) => {
    const numericCatId = Number(categoryId);
    if (numericCatId === 1) {
      setPrompts([
        {
          id: 1,
          title: 'Java Kod Optimizasyonu',
          status: 'PUBLISHED',
          category: { id: 1 },
          versions: [{ id: 1, versionNumber: "1.0", content: 'Sen bir kıdemli Java geliştiricisisin. Sana verilen kodları performans ve okunabilirlik açısından optimize et.' }]
        }
      ]);
    } else if (numericCatId === 2) {
      setPrompts([
        {
          id: 2,
          title: 'Instagram & LinkedIn Post Sihirbazı',
          status: 'PUBLISHED',
          category: { id: 2 },
          versions: [{ id: 2, versionNumber: "1.0", content: 'Sen profesyonel bir dijital pazarlama uzmanı ve metin yazarısın. Sana verilen konuları viral bir sosyal medya postuna dönüştür.' }]
        }
      ]);
    } else if (numericCatId === 3) {
      setPrompts([
        {
          id: 3,
          title: 'Sinematik Sahne Tasarımcısı',
          status: 'DRAFT',
          category: { id: 3 },
          versions: [{ id: 3, versionNumber: "1.0", content: 'Sen ödüllü bir Hollywood senaristisin. Verilen kısa fikirleri derinlikli bir film sahnesi senaryosuna dönüştür.' }]
        }
      ]);
    } else {
      setPrompts([]);
    }
  };

  // 3. Prompt Durum Güncelleme (Yayınla / Arşivle)
  const handleStatusChange = async (id, action) => {
    const isMockId = typeof id === 'string' || id > 1000000;

    if (isMockId) {
      const newStatus = action === 'publish' ? 'PUBLISHED' : action === 'archive' ? 'ARCHIVED' : 'DRAFT';
      const updatedPrompts = prompts.map(p => p.id === id ? { ...p, status: newStatus } : p);
      setPrompts(updatedPrompts);
      if (selectedPrompt?.id === id) {
        setSelectedPrompt(prev => ({ ...prev, status: newStatus }));
      }
      alert(`Mock prompt başarıyla ${newStatus === 'PUBLISHED' ? 'yayınlandı' : 'arşivlendi'}!`);
      return;
    }

    try {
      const endpoint = `http://localhost:8080/api/prompts/${id}/${action}`;
      const res = await axios.patch(endpoint);

      const updatedPrompts = prompts.map(p => p.id === id ? res.data : p);
      setPrompts(updatedPrompts);
      if (selectedPrompt?.id === id) {
        setSelectedPrompt(res.data);
      }
    } catch (err) {
      console.error("Durum güncellenirken hata oluştu:", err);
      alert("Durum güncellenemedi. Lütfen backend bağlantınızı ve ID formatını kontrol edin.");
    }
  };

  // 4. Favori Ekleme / Çıkarma Mekanizması (Toggle)
  const toggleFavorite = async (promptId) => {
    const numericPromptId = Number(promptId);
    const isFav = favorites.includes(numericPromptId);

    try {
      // Backend'deki FavoriteController yapısına uygun olarak /api/favorites/toggle endpoint'ine istek atıyoruz
      await axios.post(`http://localhost:8080/api/favorites/toggle?promptId=${numericPromptId}&userId=1`);

      if (isFav) {
        setFavorites(favorites.filter(id => id !== numericPromptId));
      } else {
        setFavorites([...favorites, numericPromptId]);
      }
    } catch (err) {
      console.error("Favori senkronizasyon hatası:", err);
      alert("Favori işlemi gerçekleştirilemedi.");
    }
  };

  // 5. Yeni Prompt / Şablon Oluşturma Formu
  const handleCreatePrompt = async (e) => {
    e.preventDefault();
    if (!newPromptTitle || !newPromptContent) return;

    const payload = {
      title: newPromptTitle,
      categoryId: Number(selectedCategoryId),
      status: 'DRAFT',
      content: newPromptContent
    };

    try {
      await axios.post('http://localhost:8080/api/prompts', payload);
      alert("Yeni prompt taslak olarak başarıyla eklendi!");
      setNewPromptTitle('');
      setNewPromptContent('');
      setActiveTab('playground');
    } catch (err) {
      console.error("Ekleme başarısız, yerel listeye ekleniyor.", err);

      const mockNewPrompt = {
        id: Date.now(),
        title: newPromptTitle,
        status: 'DRAFT',
        category: { id: Number(selectedCategoryId) },
        versions: [{ id: Date.now() + 1, versionNumber: "1.0", content: newPromptContent }]
      };
      setPrompts([mockNewPrompt, ...prompts]);
      alert("Yeni prompt yerel listeye başarıyla eklendi!");
      setNewPromptTitle('');
      setNewPromptContent('');
      setActiveTab('playground');
    }
  };

  // 6. Yapay Zeka Yanıt Simülatörü / Çalıştırma
  const handleExecute = async () => {
    if (!selectedPrompt) return;

    const actualVersionId = selectedPrompt.versions?.[0]?.id || selectedPrompt.id;

    setLoading(true);
    setAiResponse('');

    try {
      const res = await axios.post(
          `http://localhost:8080/api/ai/execute?versionId=${actualVersionId}&userId=1`,
          userInput,
          { headers: { 'Content-Type': 'text/plain' } }
      );
      setAiResponse(res.data);
    } catch (err) {
      console.error("Backend yanıt vermedi, AI simülatörü devreye giriyor...");

      setTimeout(() => {
        if (selectedPrompt.title.includes("Java") || selectedPrompt.id === 1) {
          setAiResponse(`🤖 [Yapay Zeka Simülatörü Yanıtı]:\n\n` +
              `Gönderdiğiniz Java kodu analiz edildi. İşte optimize edilmiş sürüm:\n\n` +
              `\`\`\`java\n` +
              `public List<String> getFilteredData(List<String> input) {\n` +
              `    if (input == null) return Collections.emptyList();\n` +
              `    return input.stream()\n` +
              `            .filter(str -> !str.isEmpty())\n` +
              `            .map(String::trim)\n` +
              `            .collect(Collectors.toList());\n` +
              `}\n` +
              `\`\`\`\n\n` +
              `💡 Analiz Notu: Bellek optimizasyonu sağlanmıştır.`);
        } else {
          setAiResponse(`🤖 [Yapay Zeka Simülatörü Yanıtı]:\n\n` +
              `İstediğiniz girdi, "${selectedPrompt.title}" şablon kurallarına göre işlendi.`);
        }
        setLoading(false);
      }, 1200);
    }
  };

  // Filtreleme mantığı
  const filteredPrompts = prompts.filter(prompt => {
    if (statusFilter === 'ALL') return true;
    return prompt.status === statusFilter;
  });

  const getPromptContent = (prompt) => {
    if (prompt.versions && prompt.versions.length > 0) {
      return prompt.versions[0].content;
    }
    return prompt.content || 'İçerik belirtilmemiş.';
  };

  const getPromptVersionNumber = (prompt) => {
    if (prompt.versions && prompt.versions.length > 0) {
      return prompt.versions[0].versionNumber || '1.0';
    }
    return '1.0';
  };

  return (
      <div style={{ padding: '20px', fontFamily: 'sans-serif', background: '#1e293b', color: '#fff', minHeight: '100vh' }}>

        {/* Üst Bar Tasarımı */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #334155', paddingBottom: '10px' }}>
          <h2>🚀 PROMPT LIBRARY UI</h2>
          <div>
            <button
                onClick={() => setActiveTab('playground')}
                style={{ padding: '10px 15px', marginRight: '10px', background: activeTab === 'playground' ? '#2563eb' : '#334155', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold' }}
            >
              🎮 Playground / Listeleme
            </button>
            <button
                onClick={() => setActiveTab('create')}
                style={{ padding: '10px 15px', background: activeTab === 'create' ? '#16a34a' : '#334155', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold' }}
            >
              ➕ Yeni Prompt Ekle
            </button>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '20px', marginTop: '20px' }}>

          {/* Sol Menü: Kategoriler ve Promptlar */}
          <div style={{ width: '35%', background: '#0f172a', padding: '15px', borderRadius: '8px' }}>

            {favorites.length > 0 && (
                <div style={{ marginBottom: '20px', background: '#1e293b', padding: '10px', borderRadius: '6px', border: '1px dashed #fbbf24' }}>
                  <h4 style={{ color: '#fbbf24', margin: '0 0 8px 0' }}>⭐ Hızlı Erişim (Favoriler)</h4>
                  <p style={{ fontSize: '12px', margin: 0, color: '#94a3b8' }}>Sistemde favoriye aldığınız {favorites.length} adet prompt şablonu bulunuyor.</p>
                </div>
            )}

            <h3>Kategoriler</h3>
            {categories.map(c => (
                <button key={c.id} onClick={() => handleCategorySelect(c.id)} style={{ display: 'block', width: '100%', margin: '5px 0', padding: '10px', textAlign: 'left', background: '#334155', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>
                  {c.name}
                </button>
            ))}

            {prompts.length > 0 && activeTab === 'playground' && (
                <div style={{ marginTop: '20px' }}>
                  <h3>Promptlar</h3>

                  {/* Durum Filtreleme Butonları */}
                  <div style={{ display: 'flex', gap: '5px', marginBottom: '10px', flexWrap: 'wrap' }}>
                    {['ALL', 'PUBLISHED', 'DRAFT', 'ARCHIVED'].map(status => (
                        <button
                            key={status}
                            onClick={() => setStatusFilter(status)}
                            style={{
                              padding: '5px 10px',
                              fontSize: '11px',
                              background: statusFilter === status ? '#2563eb' : '#1e293b',
                              color: '#fff',
                              border: '1px solid #475569',
                              borderRadius: '4px',
                              cursor: 'pointer'
                            }}
                        >
                          {status}
                        </button>
                    ))}
                  </div>

                  {/* Filtrelenmiş Prompt Listesi */}
                  {filteredPrompts.map(p => {
                    const isFav = favorites.includes(Number(p.id));
                    return (
                        <div key={p.id} style={{ margin: '8px 0', padding: '10px', background: selectedPrompt?.id === p.id ? '#1e3a8a' : '#475569', borderRadius: '4px', border: selectedPrompt?.id === p.id ? '1px solid #2563eb' : 'none' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <span onClick={() => { setSelectedPrompt(p); setAiResponse(''); }} style={{ cursor: 'pointer', fontWeight: 'bold', flex: 1 }}>
                              {p.title}
                            </span>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                              <span
                                  onClick={() => toggleFavorite(p.id)}
                                  style={{ cursor: 'pointer', fontSize: '16px', color: isFav ? '#fbbf24' : '#94a3b8' }}
                                  title="Favorilere Ekle/Çıkar"
                              >
                                {isFav ? '★' : '☆'}
                              </span>
                              <span style={{ fontSize: '10px', color: p.status === 'PUBLISHED' ? '#34d399' : p.status === 'DRAFT' ? '#fbbf24' : '#ef4444' }}>
                                [{p.status || 'PUBLISHED'}]
                              </span>
                            </div>
                          </div>

                          {/* Aksiyon Butonları */}
                          <div style={{ marginTop: '8px', display: 'flex', gap: '5px' }}>
                            {p.status === 'DRAFT' && (
                                <button onClick={() => handleStatusChange(p.id, 'publish')} style={{ background: '#16a34a', color: '#fff', border: 'none', padding: '3px 8px', fontSize: '11px', borderRadius: '3px', cursor: 'pointer' }}>Yayınla</button>
                            )}
                            {p.status !== 'ARCHIVED' && (
                                <button onClick={() => handleStatusChange(p.id, 'archive')} style={{ background: '#dc3545', color: '#fff', border: 'none', padding: '3px 8px', fontSize: '11px', borderRadius: '3px', cursor: 'pointer' }}>Arşivle</button>
                            )}
                          </div>
                        </div>
                    );
                  })}
                  {filteredPrompts.length === 0 && <p style={{ color: '#94a3b8', fontSize: '13px' }}>Bu durumda prompt bulunamadı.</p>}
                </div>
            )}
          </div>

          {/* Sağ Panel: Çalıştırma Alanı VEYA Form Ekranı */}
          <div style={{ flex: 1, background: '#0f172a', padding: '15px', borderRadius: '8px' }}>

            {activeTab === 'playground' ? (
                selectedPrompt ? (
                    <div>
                      <h3>{selectedPrompt.title}</h3>
                      <p style={{ background: '#1e293b', padding: '10px', borderRadius: '4px', color: '#cbd5e1' }}>
                        <strong>Şablon İçeriği (v{getPromptVersionNumber(selectedPrompt)}):</strong> <br/>
                        <span style={{ fontStyle: 'italic', display: 'inline-block', marginTop: '5px' }}>
                        {getPromptContent(selectedPrompt)}
                      </span>
                      </p>

                      <textarea
                          rows="5"
                          style={{ width: '100%', background: '#1e293b', color: '#fff', border: '1px solid #475569', padding: '10px', borderRadius: '4px', boxSizing: 'border-box' }}
                          value={userInput}
                          onChange={(e) => setUserInput(e.target.value)}
                          placeholder="Yapay zekaya göndermek istediğiniz ek metni veya kodunuzu buraya girin..."
                      />

                      <button onClick={handleExecute} disabled={loading} style={{ width: '100%', padding: '12px', marginTop: '10px', background: '#16a34a', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold' }}>
                        {loading ? "Yapay Zeka Düşünüyor..." : "Promptu Çalıştır"}
                      </button>

                      {(aiResponse || loading) && (
                          <div style={{ marginTop: '20px', background: '#1e293b', padding: '15px', borderRadius: '4px' }}>
                            <h4 style={{ color: '#34d399', margin: '0 0 10px 0' }}>Sonuç / Yanıt:</h4>
                            <pre style={{ whiteSpace: 'pre-wrap', margin: 0, fontFamily: 'monospace' }}>{loading ? "Bekleniyor..." : aiResponse}</pre>
                          </div>
                      )}
                    </div>
                ) : (
                    <p style={{ color: '#94a3b8' }}>Lütfen soldan bir kategori seçip ardından çalıştırmak istediğiniz promptu seçin.</p>
                )
            ) : (
                /* Yeni Prompt Oluşturma Formu */
                <div>
                  <h3>➕ Yeni Yapay Zeka Prompt Şablonu Ekle</h3>
                  <form onSubmit={handleCreatePrompt} style={{ display: 'flex', flexDirection: 'column', gap: '15px', marginTop: '15px' }}>

                    <div>
                      <label style={{ display: 'block', marginBottom: '5px', color: '#94a3b8' }}>Prompt Başlığı:</label>
                      <input
                          type="text"
                          value={newPromptTitle}
                          onChange={(e) => setNewPromptTitle(e.target.value)}
                          placeholder="Örn: SQL Sorgu Sihirbazı"
                          style={{ width: '100%', background: '#1e293b', color: '#fff', border: '1px solid #475569', padding: '10px', borderRadius: '4px', boxSizing: 'border-box' }}
                          required
                      />
                    </div>

                    <div>
                      <label style={{ display: 'block', marginBottom: '5px', color: '#94a3b8' }}>Kategori Seçin:</label>
                      <select
                          value={selectedCategoryId}
                          onChange={(e) => setSelectedCategoryId(e.target.value)}
                          style={{ width: '100%', background: '#1e293b', color: '#fff', border: '1px solid #475569', padding: '10px', borderRadius: '4px', boxSizing: 'border-box' }}
                      >
                        {categories.map(cat => (
                            <option key={cat.id} value={cat.id}>{cat.name}</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label style={{ display: 'block', marginBottom: '5px', color: '#94a3b8' }}>Sistem Prompt Şablon İçeriği (v1.0):</label>
                      <textarea
                          rows="6"
                          value={newPromptContent}
                          onChange={(e) => setNewPromptContent(e.target.value)}
                          placeholder="Yapay zekanın bürünmesini istediğiniz rolü ve ana şablon komutunu buraya yazın..."
                          style={{ width: '100%', background: '#1e293b', color: '#fff', border: '1px solid #475569', padding: '10px', borderRadius: '4px', boxSizing: 'border-box' }}
                          required
                      />
                    </div>

                    <button type="submit" style={{ width: '100%', padding: '12px', background: '#16a34a', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold' }}>
                      💾 Sistem Şablonunu Kaydet (Taslak)
                    </button>
                  </form>
                </div>
            )}
          </div>

        </div>
      </div>
  );
}

export default App;