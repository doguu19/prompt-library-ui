import { useEffect, useState } from 'react';
import { promptService } from './services/api'; // Senaryona uygun import

function App() {
    const [prompts, setPrompts] = useState([]);
    const [loading, setLoading] = useState(true);

    // Verileri çekme fonksiyonu
    const fetchPrompts = async () => {
        try {
            setLoading(true);
            const response = await promptService.getAllPrompts();
            setPrompts(response.data);
        } catch (error) {
            console.error("Veri çekme hatası:", error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchPrompts();
    }, []);

    // Yayınlama ve Arşivleme işlemleri
    const handleStatusChange = async (id, action) => {
        try {
            if (action === 'publish') await promptService.publishPrompt(id);
            else if (action === 'archive') await promptService.archivePrompt(id);

            // İşlem başarılıysa listeyi tekrar güncelle
            fetchPrompts();
        } catch (error) {
            console.error("Durum güncelleme hatası:", error);
        }
    };

    return (
        <div style={{ padding: '20px', fontFamily: 'sans-serif', background: '#1e293b', color: '#fff', minHeight: '100vh' }}>
            <h1>Prompt Library UI</h1>

            {loading ? (
                <p>Yükleniyor...</p>
            ) : (
                <div>
                    {prompts.map((prompt) => (
                        <div key={prompt.id} style={{ background: '#3f172a', padding: '15px', marginBottom: '10px', borderRadius: '8px' }}>
                            <h3>{prompt.title}</h3>
                            <p>{prompt.description}</p>
                            <span>Durum: {prompt.status}</span>

                            <div style={{ marginTop: '10px' }}>
                                <button onClick={() => handleStatusChange(prompt.id, 'publish')}>Yayınla</button>
                                <button onClick={() => handleStatusChange(prompt.id, 'archive')}>Arşivle</button>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Buraya form kısmını veya diğer bileşenlerini ekleyebilirsin */}
        </div>
    );
}

export default App;