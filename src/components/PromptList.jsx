import React, { useState, useEffect } from 'react';
import { promptService } from '../services/api';

const PromptList = () => {
    const [prompts, setPrompts] = useState([]);
    const [filter, setFilter] = useState('ALL'); // ALL, PUBLISHED, DRAFT, ARCHIVED
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        loadPrompts();
    }, []);

    const loadPrompts = async () => {
        try {
            setLoading(true);
            const response = await promptService.getAllPrompts();
            setPrompts(response.data);
        } catch (error) {
            console.error("Promptlar yüklenirken hata oluştu:", error);
        } finally {
            setLoading(false);
        }
    };

    const handleStatusChange = async (id, action) => {
        try {
            if (action === 'publish') await promptService.publishPrompt(id);
            if (action === 'archive') await promptService.archivePrompt(id);
            loadPrompts(); // Listeyi yenile
        } catch (error) {
            alert("Durum güncellenirken bir hata oluştu!");
        }
    };

    const filteredPrompts = prompts.filter(prompt => {
        if (filter === 'ALL') return true;
        return prompt.status === filter;
    });

    if (loading) return <div style={{ padding: '20px' }}>Yükleniyor...</div>;

    return (
        <div style={{ padding: '20px', fontFamily: 'Arial, sans-serif' }}>
            <h2>📋 Prompt Kütüphanesi</h2>

            {/* Filtreleme Butonları */}
            <div style={{ marginBottom: '20px' }}>
                {['ALL', 'PUBLISHED', 'DRAFT', 'ARCHIVED'].map(status => (
                    <button
                        key={status}
                        onClick={() => setFilter(status)}
                        style={{
                            marginRight: '10px',
                            padding: '8px 16px',
                            backgroundColor: filter === status ? '#007bff' : '#f8f9fa',
                            color: filter === status ? 'white' : 'black',
                            border: '1px solid #dee2e6',
                            borderRadius: '4px',
                            cursor: 'pointer'
                        }}
                    >
                        {status}
                    </button>
                ))}
            </div>

            {/* Prompt Kartları */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
                {filteredPrompts.map(prompt => (
                    <div key={prompt.id} style={{ border: '1px solid #ccc', padding: '15px', borderRadius: '8px', backgroundColor: '#fff' }}>
                        <h3>{prompt.title}</h3>
                        <p>{prompt.description}</p>
                        <p><strong>Durum:</strong> <span style={{
                            color: prompt.status === 'PUBLISHED' ? 'green' : prompt.status === 'DRAFT' ? 'orange' : 'red'
                        }}>{prompt.status}</span></p>

                        {/* Aksiyon Butonları */}
                        <div style={{ marginTop: '10px' }}>
                            {prompt.status === 'DRAFT' && (
                                <button onClick={() => handleStatusChange(prompt.id, 'publish')} style={{ marginRight: '10px', backgroundColor: '#28a745', color: 'white', border: 'none', padding: '5px 10px', borderRadius: '4px', cursor: 'pointer' }}>
                                    Yayınla
                                </button>
                            )}
                            {prompt.status !== 'ARCHIVED' && (
                                <button onClick={() => handleStatusChange(prompt.id, 'archive')} style={{ backgroundColor: '#dc3545', color: 'white', border: 'none', padding: '5px 10px', borderRadius: '4px', cursor: 'pointer' }}>
                                    Arşivle
                                </button>
                            )}
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};

export default PromptList;