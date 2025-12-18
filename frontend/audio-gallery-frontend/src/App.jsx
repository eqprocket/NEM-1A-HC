import { useState, useEffect, useCallback } from 'react';
import { BrowserRouter as Router, Routes, Route, Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { motion, AnimatePresence } from 'framer-motion';
import Cropper from 'react-easy-crop';
import { Button } from '@/components/ui/button.jsx';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card.jsx';
import { Input } from '@/components/ui/input.jsx';
import { Label } from '@/components/ui/label.jsx';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog.jsx';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Play, Pause, Settings as SettingsIcon, Upload, Trash2, Edit, Plus, Crop, X, Check, User } from 'lucide-react';
import PublicGallery from './pages/PublicGallery';
import Settings from './pages/Settings';
import AdComponent from './components/AdComponent';
import './App.css';

const API_BASE_URL = '/api';

// Componente para aplicar o tema dinamicamente
const applyTheme = (theme) => {
    const root = document.documentElement;
    const styleMap = { primaryColor: '--primary', backgroundColor: '--background', textColor: '--foreground', fontFamily: '--font-family' };
    for (const [key, value] of Object.entries(theme)) {
        if (styleMap[key] && value) {
            root.style.setProperty(styleMap[key], value);
        }
    }
};

function ThemeApplier({ children }) {
    useEffect(() => {
        axios.get(`${API_BASE_URL}/theme`).then(response => applyTheme(response.data)).catch(err => console.error("Erro ao carregar tema:", err));
    }, []);
    return children;
}

function ThemeEditor() {
    const [settings, setSettings] = useState({ primaryColor: '#4f46e5', backgroundColor: '#ffffff', textColor: '#111827', fontFamily: "'Inter', sans-serif" });
    useEffect(() => { axios.get(`${API_BASE_URL}/theme`).then(response => { if (Object.keys(response.data).length > 0) setSettings(s => ({...s, ...response.data})); }); }, []);
    const handleSettingChange = (key, value) => { const newSettings = { ...settings, [key]: value }; setSettings(newSettings); applyTheme(newSettings); };
    const handleSave = async () => { try { await axios.post(`${API_BASE_URL}/theme`, settings, { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } }); alert('Tema salvo!'); } catch (error) { alert('Erro ao salvar tema.'); } };
    return (<Card><CardHeader><CardTitle>Personalização</CardTitle></CardHeader><CardContent className="space-y-6"><div className="flex items-center justify-between"><Label htmlFor="primaryColor">Cor Primária</Label><Input id="primaryColor" type="color" value={settings.primaryColor} onChange={e => handleSettingChange('primaryColor', e.target.value)} className="w-24"/></div><div className="flex items-center justify-between"><Label htmlFor="backgroundColor">Cor de Fundo</Label><Input id="backgroundColor" type="color" value={settings.backgroundColor} onChange={e => handleSettingChange('backgroundColor', e.target.value)} className="w-24"/></div><div className="flex items-center justify-between"><Label htmlFor="textColor">Cor do Texto</Label><Input id="textColor" type="color" value={settings.textColor} onChange={e => handleSettingChange('textColor', e.target.value)} className="w-24"/></div><div className="flex items-center justify-between"><Label htmlFor="fontFamily">Fonte</Label><select id="fontFamily" value={settings.fontFamily} onChange={e => handleSettingChange('fontFamily', e.target.value)} className="p-2 border rounded-md bg-background"><option value="'Inter', sans-serif">Inter</option><option value="'Roboto Slab', serif">Roboto Slab</option><option value="'Lora', serif">Lora</option></select></div><div className="flex justify-end"><Button onClick={handleSave}>Salvar Tema</Button></div></CardContent></Card>);
}

function ImageCropDialog({ imageSrc, onSave, onCancel }) {
    const [crop, setCrop] = useState({ x: 0, y: 0 });
    const [zoom, setZoom] = useState(1);
    const [croppedAreaPixels, setCroppedAreaPixels] = useState(null);
    const onCropComplete = useCallback((_croppedArea, croppedAreaPixels) => { setCroppedAreaPixels(croppedAreaPixels); }, []);
    return (<Dialog open={true} onOpenChange={onCancel}><DialogContent className="max-w-2xl h-[80vh] flex flex-col"><DialogHeader><DialogTitle>Ajustar Imagem</DialogTitle></DialogHeader><div className="relative flex-grow bg-muted"><Cropper image={imageSrc} crop={crop} zoom={zoom} aspect={1} cropShape="round" showGrid={false} onCropChange={setCrop} onZoomChange={setZoom} onCropComplete={onCropComplete} /></div><div className="flex items-center gap-4 pt-4"><Label>Zoom</Label><Input type="range" min={1} max={3} step={0.1} value={zoom} onChange={(e) => setZoom(Number(e.target.value))} className="w-full" /></div><div className="flex justify-end gap-2 pt-4"><Button variant="outline" onClick={onCancel}>Cancelar</Button><Button onClick={() => onSave({ ...croppedAreaPixels, zoom })}>Salvar</Button></div></DialogContent></Dialog>);
}

function FotoCircular({ foto, onAudioPlay, currentAudio, isPlaying, isExpanded, onPhotoClick }) {
    const [hoveredAudioId, setHoveredAudioId] = useState(null);
    const imageStyle = foto.crop_data ? { transform: `scale(${foto.crop_data.zoom}) translate(${-foto.crop_data.x}px, ${-foto.crop_data.y}px)`, transformOrigin: 'top left' } : {};
    const ORBIT_RADIUS_X = 150, ORBIT_RADIUS_Y = 155, ANGLE_STEP = foto.audios.length > 0 ? (2 * Math.PI) / foto.audios.length : 0;
    const audioVariants = { open: (i) => ({ x: ORBIT_RADIUS_X * Math.cos(i * ANGLE_STEP), y: ORBIT_RADIUS_Y * Math.sin(i * ANGLE_STEP), opacity: 1, scale: 1, transition: { type: 'spring', stiffness: 400, damping: 24 } }), closed: { x: 0, y: 0, opacity: 0, scale: 0, transition: { duration: 0.2 } } };
    return (<motion.div className="foto-container" style={{ zIndex: isExpanded ? 20 : 1 }}><div className="foto-circulo" onClick={() => onPhotoClick(foto.id)}><motion.img src={`${API_BASE_URL}/${foto.caminho_foto}`} alt={foto.nome} style={imageStyle} /></div><AnimatePresence>{isExpanded && <motion.div className="audio-orbita" initial="closed" animate="open" exit="closed" variants={{ open: { transition: { staggerChildren: 0.07 } }, closed: { transition: { staggerChildren: 0.05, staggerDirection: -1 } } }}>{foto.audios.map((audio, index) => <motion.div key={audio.id} className="audio-circulo" custom={index} variants={audioVariants} onHoverStart={() => setHoveredAudioId(audio.id)} onHoverEnd={() => setHoveredAudioId(null)} onClick={(e) => { e.stopPropagation(); onAudioPlay(audio); }} style={{ backgroundImage: audio.caminho_foto_audio ? `url(${API_BASE_URL}/${audio.caminho_foto_audio})` : 'none' }}>{currentAudio?.id === audio.id && isPlaying ? <Pause className="w-6 h-6" /> : <Play className="w-6 h-6" />}<AnimatePresence>{hoveredAudioId === audio.id && <motion.div className="audio-info-card" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 10 }}><h4>{audio.nome_audio}</h4>{audio.descricao && <p>{audio.descricao}</p>}</motion.div>}</AnimatePresence></motion.div>)}</motion.div>}</AnimatePresence><h3 className="mt-2 font-semibold text-center">{foto.nome}</h3></motion.div>);
}

function Gallery() {
    const [fotos, setFotos] = useState([]);
    const [currentPage, setCurrentPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [loading, setLoading] = useState(true);
    const [currentAudio, setCurrentAudio] = useState(null);
    const [isPlaying, setIsPlaying] = useState(false);
    const [audioElement, setAudioElement] = useState(null);
    const [activePhotoId, setActivePhotoId] = useState(null);

    const fetchFotos = useCallback(async (pageToLoad) => {
        setLoading(true);
        const token = localStorage.getItem('token');
        if (!token) {
            // Se não tem token, não carrega nada na home privada.
            // Opcional: Redirecionar para login ou mostrar mensagem.
            setLoading(false);
            return;
        }

        try {
            const { data } = await axios.get(`${API_BASE_URL}/fotos?page=${pageToLoad}`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            if (data && Array.isArray(data.fotos)) {
                setFotos(prevFotos => pageToLoad === 1 ? data.fotos : [...prevFotos, ...data.fotos]);
                setCurrentPage(data.current_page);
                setTotalPages(data.total_pages);
            } else {
                console.error("API não retornou um array de fotos:", data);
                if (pageToLoad === 1) setFotos([]);
            }
        } catch (error) {
            console.error('Erro ao carregar fotos:', error);
            // if 401, logout
            if(error.response && error.response.status === 401) {
                localStorage.removeItem('token');
            }
            setFotos([]);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => { fetchFotos(1); }, [fetchFotos]);

    const handleLoadMore = () => { if (currentPage < totalPages && !loading) fetchFotos(currentPage + 1); };
    const reproduzirAudio = (audio) => { if (audioElement) audioElement.pause(); if (currentAudio?.id === audio.id && isPlaying) { setIsPlaying(false); return; } const newAudio = new Audio(`${API_BASE_URL}/${audio.caminho_audio}`); newAudio.play(); setAudioElement(newAudio); setCurrentAudio(audio); setIsPlaying(true); newAudio.onended = () => setIsPlaying(false); };
    const handlePhotoClick = (id) => setActivePhotoId(p => p === id ? null : id);

    // Check auth
    if (!localStorage.getItem('token')) {
        return <div className="min-h-screen flex flex-col items-center justify-center space-y-4">
            <h1 className="text-4xl font-bold">Maran.app</h1>
            <p>Faça login para ver sua galeria.</p>
            <Link to="/admin"><Button>Entrar</Button></Link>
        </div>
    }

    return (
        <div className="min-h-screen bg-background text-foreground p-6">
            <div className="container mx-auto">
                <AdComponent adSlot="1234567890" />
                <div className="flex justify-between items-center mb-12">
                    <h1 className="text-4xl font-bold">Galeria de Áudios</h1>
                    <div className="flex gap-2">
                        <Link to="/settings"><Button variant="outline" className="flex items-center gap-2"><User className="w-4 h-4" /> Conta</Button></Link>
                        <Link to="/admin"><Button variant="outline" className="flex items-center gap-2"><SettingsIcon className="w-4 h-4" />Admin</Button></Link>
                    </div>
                </div>
                <div className="flex flex-wrap justify-center items-start gap-x-34 gap-y-34 p-10">{fotos.map(foto => (<FotoCircular key={foto.id} foto={foto} onAudioPlay={reproduzirAudio} currentAudio={currentAudio} isPlaying={isPlaying} isExpanded={activePhotoId === foto.id} onPhotoClick={handlePhotoClick} />))}</div>
                {loading && currentPage === 1 && <p className="text-center">Carregando...</p>}
                {!loading && currentPage < totalPages && <div className="text-center mt-12"><Button onClick={handleLoadMore} disabled={loading}>{loading ? 'A carregar...' : 'Carregar Mais'}</Button></div>}
                {fotos.length === 0 && !loading && <div className="text-center py-12"><p className="text-muted-foreground text-lg">Nenhuma foto encontrada.</p></div>}
            </div>
        </div>
    );
}

function Login({ onLogin }) {
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError('');
        try {
            const response = await axios.post(`${API_BASE_URL}/auth/login`, { username, password });
            localStorage.setItem('token', response.data.token);
            localStorage.setItem('username', response.data.username);
            onLogin();
        } catch (error) {
            setError('Credenciais inválidas');
        } finally {
            setLoading(false);
        }
    };
    return (
        <div className="min-h-screen bg-background flex items-center justify-center p-6">
            <Card className="w-full max-w-md">
                <CardHeader><CardTitle className="text-2xl text-center">Login</CardTitle></CardHeader>
                <CardContent>
                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div>
                            <Label htmlFor="username">Usuário</Label>
                            <Input id="username" type="text" value={username} onChange={(e) => setUsername(e.target.value)} required />
                        </div>
                        <div>
                            <Label htmlFor="password">Senha</Label>
                            <Input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
                        </div>
                        {error && <p className="text-destructive text-sm">{error}</p>}
                        <Button type="submit" className="w-full" disabled={loading}>{loading ? 'Entrando...' : 'Entrar'}</Button>
                    </form>
                </CardContent>
            </Card>
        </div>
    );
}

function AdminPanel() {
    const [fotos, setFotos] = useState([]);
    const [isAuthenticated, setIsAuthenticated] = useState(false);
    const [loading, setLoading] = useState(true);
    const navigate = useNavigate();

    const carregarFotosAdmin = useCallback(async () => {
        try {
            const response = await axios.get(`${API_BASE_URL}/fotos?page=1&per_page=999`, {
                 headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
            });
            if (response.data && Array.isArray(response.data.fotos)) {
                setFotos(response.data.fotos);
            }
        } catch (error) {
            console.error('Erro ao carregar fotos para o admin:', error);
            setFotos([]);
        }
    }, []);

    const verificarAutenticacao = useCallback(async () => {
        const token = localStorage.getItem('token');
        if (!token) {
            setLoading(false);
            return;
        }
        try {
            await axios.get(`${API_BASE_URL}/auth/verify`, { headers: { Authorization: `Bearer ${token}` } });
            setIsAuthenticated(true);
            await carregarFotosAdmin();
        } catch (error) {
            localStorage.removeItem('token');
            setIsAuthenticated(false);
        } finally {
            setLoading(false);
        }
    }, [carregarFotosAdmin]);

    useEffect(() => {
        verificarAutenticacao();
    }, [verificarAutenticacao]);

    const logout = () => {
        localStorage.removeItem('token');
        localStorage.removeItem('username');
        setIsAuthenticated(false);
        navigate('/');
    };

    if (loading) return <div className="min-h-screen flex items-center justify-center">Carregando...</div>;
    if (!isAuthenticated) return <Login onLogin={verificarAutenticacao} />;

    return <AdminDashboard fotos={fotos} onFotosChange={carregarFotosAdmin} onLogout={logout} />;
}

function AdminDashboard({ fotos, onFotosChange, onLogout }) {
    const [editingImage, setEditingImage] = useState(null);
    const [editingFotoId, setEditingFotoId] = useState(null);
    const [editingAudioId, setEditingAudioId] = useState(null);

    const handleSaveCrop = async (cropData) => {
        if (!editingImage) return;
        try {
            await axios.put(`${API_BASE_URL}/fotos/${editingImage.id}/crop`, { crop_data: cropData }, { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } });
            onFotosChange();
        } catch (err) {
            alert("Falha ao salvar recorte.");
        } finally {
            setEditingImage(null);
        }
    };

    const adicionarFoto = async (formData) => {
        try {
            await axios.post(`${API_BASE_URL}/fotos`, formData, { headers: { 'Content-Type': 'multipart/form-data', Authorization: `Bearer ${localStorage.getItem('token')}` } });
            onFotosChange();
        } catch (err) {
            alert(err.response?.data?.erro || 'Falha ao adicionar foto.');
        }
    };

    const removerFoto = async (id) => {
        if (!confirm('Tem certeza?')) return;
        try {
            await axios.delete(`${API_BASE_URL}/fotos/${id}`, { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } });
            onFotosChange();
        } catch (err) {
            alert('Falha ao remover foto.');
        }
    };

    const handleUpdateFoto = async (fotoId, formData) => {
        try {
            await axios.put(`${API_BASE_URL}/fotos/${fotoId}`, formData, { headers: { 'Content-Type': 'multipart/form-data', Authorization: `Bearer ${localStorage.getItem('token')}` } });
            onFotosChange();
            setEditingFotoId(null);
        } catch (err) {
            alert("Falha ao atualizar foto.");
        }
    };

    const adicionarAudio = async (id, formData) => {
        try {
            await axios.post(`${API_BASE_URL}/fotos/${id}/audios`, formData, { headers: { 'Content-Type': 'multipart/form-data', Authorization: `Bearer ${localStorage.getItem('token')}` } });
            onFotosChange();
        } catch (err) {
            alert(err.response?.data?.erro || 'Falha ao adicionar áudio.');
        }
    };

    const removerAudio = async (id) => {
        if (!confirm('Tem certeza?')) return;
        try {
            await axios.delete(`${API_BASE_URL}/audios/${id}`, { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } });
            onFotosChange();
        } catch (err) {
            alert('Falha ao remover áudio.');
        }
    };

    const handleUpdateAudio = async (audioId, formData) => {
        try {
            await axios.put(`${API_BASE_URL}/audios/${audioId}`, formData, { headers: { 'Content-Type': 'multipart/form-data', Authorization: `Bearer ${localStorage.getItem('token')}` } });
            onFotosChange();
            setEditingAudioId(null);
        } catch (err) {
            alert("Falha ao atualizar áudio.");
        }
    };

    return (
        <div className="min-h-screen bg-muted/40 p-6">
            <div className="container mx-auto">
                <div className="flex justify-between items-center mb-8">
                    <h1 className="text-3xl font-bold">Painel Administrativo</h1>
                    <div className="flex gap-4">
                        <Link to="/"><Button variant="outline">Ver Galeria</Button></Link>
                         <Link to="/settings"><Button variant="outline"><User className="w-4 h-4 mr-2"/>Conta</Button></Link>
                        <Button variant="destructive" onClick={onLogout}>Sair</Button>
                    </div>
                </div>
                <Tabs defaultValue="geral">
                    <TabsList className="grid w-full grid-cols-2">
                        <TabsTrigger value="geral">Gerenciar Conteúdo</TabsTrigger>
                        <TabsTrigger value="tema">Personalizar Tema</TabsTrigger>
                    </TabsList>
                    <TabsContent value="geral" className="mt-6">
                        <div className="mb-6"><UploadFotoForm onSubmit={adicionarFoto} /></div>
                        <div className="grid gap-6">
                            {fotos.map(foto => (
                                <FotoAdminCard
                                    key={foto.id}
                                    foto={foto}
                                    onRemoveFoto={removerFoto}
                                    onAddAudio={adicionarAudio}
                                    onRemoveAudio={removerAudio}
                                    onEditImage={setEditingImage}
                                    editingFotoId={editingFotoId}
                                    onSetEditingFoto={setEditingFotoId}
                                    onUpdateFoto={handleUpdateFoto}
                                    editingAudioId={editingAudioId}
                                    onSetEditingAudio={setEditingAudioId}
                                    onUpdateAudio={handleUpdateAudio}
                                />
                            ))}
                        </div>
                    </TabsContent>
                    <TabsContent value="tema" className="mt-6"><ThemeEditor /></TabsContent>
                </Tabs>
                {editingImage && <ImageCropDialog imageSrc={editingImage.src} initialCropData={editingImage.crop} onSave={(crop) => handleSaveCrop(crop)} onCancel={() => setEditingImage(null)} />}
            </div>
        </div>
    );
}

function FotoAdminCard({ foto, onRemoveFoto, onAddAudio, onRemoveAudio, onEditImage, editingFotoId, onSetEditingFoto, onUpdateFoto, editingAudioId, onSetEditingAudio, onUpdateAudio }) {
    const [editedName, setEditedName] = useState(foto.nome);
    const [editedFile, setEditedFile] = useState(null);

    const handleSaveEdit = () => {
        const formData = new FormData();
        formData.append('nome', editedName);
        if (editedFile) {
            formData.append('foto', editedFile);
        }
        onUpdateFoto(foto.id, formData);
    };

    const handleCancelEdit = () => {
        setEditedName(foto.nome);
        setEditedFile(null);
        onSetEditingFoto(null);
    };

    if (editingFotoId === foto.id) {
        return (
            <Card className="ring-2 ring-primary">
                <CardHeader><CardTitle>Editando: {foto.nome}</CardTitle></CardHeader>
                <CardContent className="space-y-4">
                    <div>
                        <Label htmlFor="edit-nome">Nome</Label>
                        <Input id="edit-nome" type="text" value={editedName} onChange={(e) => setEditedName(e.target.value)} />
                    </div>
                    <div>
                        <Label htmlFor="edit-foto">Trocar Foto (opcional)</Label>
                        <Input id="edit-foto" type="file" accept="image/*" onChange={(e) => setEditedFile(e.target.files[0])} />
                    </div>
                    <div className="flex justify-end gap-2">
                        <Button variant="ghost" onClick={handleCancelEdit}><X className="w-4 h-4 mr-2"/>Cancelar</Button>
                        <Button onClick={handleSaveEdit}><Check className="w-4 h-4 mr-2"/>Salvar</Button>
                    </div>
                </CardContent>
            </Card>
        );
    }

    return (
        <Card>
            <CardHeader>
                <div className="flex justify-between items-center">
                    <CardTitle className="flex items-center gap-4">
                        <div className="w-16 h-16 rounded-md overflow-hidden bg-muted"><img src={`${API_BASE_URL}/${foto.caminho_foto}`} alt={foto.nome} className="w-full h-full object-cover" /></div>
                        <span>{foto.nome}</span>
                    </CardTitle>
                    <div className="flex gap-2">
                        <Button variant="outline" size="icon" onClick={() => onSetEditingFoto(foto.id)}><Edit className="w-4 h-4" /></Button>
                        <Button variant="outline" size="icon" onClick={() => onEditImage({ id: foto.id, src: `${API_BASE_URL}/${foto.caminho_foto}`, crop: foto.crop_data })}><Crop className="w-4 h-4" /></Button>
                        <Button variant="destructive" size="icon" onClick={() => onRemoveFoto(foto.id)}><Trash2 className="w-4 h-4" /></Button>
                    </div>
                </div>
            </CardHeader>
            <CardContent>
                <div className="mb-4"><UploadAudioForm fotoId={foto.id} onSubmit={onAddAudio} /></div>
                <div className="space-y-2">
                    <h4 className="font-semibold">Áudios ({foto.audios.length})</h4>
                    {foto.audios.map(audio => (
                        <AudioAdminItem
                            key={audio.id}
                            audio={audio}
                            onRemoveAudio={onRemoveAudio}
                            onUpdateAudio={onUpdateAudio}
                            isEditing={editingAudioId === audio.id}
                            onSetEditing={onSetEditingAudio}
                        />
                    ))}
                </div>
            </CardContent>
        </Card>
    );
}

function AudioAdminItem({ audio, onRemoveAudio, onUpdateAudio, isEditing, onSetEditing }) {
    const [nome, setNome] = useState(audio.nome_audio);
    const [descricao, setDescricao] = useState(audio.descricao || "");
    const [novoArquivoAudio, setNovoArquivoAudio] = useState(null);
    const [novaFotoAudio, setNovaFotoAudio] = useState(null);

    const handleSave = () => {
        const formData = new FormData();
        formData.append('nome_audio', nome);
        formData.append('descricao', descricao);
        if (novoArquivoAudio) formData.append('audio', novoArquivoAudio);
        if (novaFotoAudio) formData.append('foto_audio', novaFotoAudio);
        onUpdateAudio(audio.id, formData);
    };

    const handleCancel = () => {
        onSetEditing(null);
        setNome(audio.nome_audio);
        setDescricao(audio.descricao || "");
        setNovoArquivoAudio(null);
        setNovaFotoAudio(null);
    };

    if (isEditing) {
        return (
            <div className="p-3 bg-secondary rounded-lg ring-2 ring-primary space-y-3">
                <h4>Editando: {audio.nome_audio}</h4>
                <Input type="text" value={nome} onChange={e => setNome(e.target.value)} placeholder="Nome do Áudio"/>
                <Input type="text" value={descricao} onChange={e => setDescricao(e.target.value)} placeholder="Descrição"/>
                <div><Label className="text-xs">Trocar Arquivo de Áudio (Opcional)</Label><Input type="file" accept="audio/*" onChange={e => setNovoArquivoAudio(e.target.files[0])}/></div>
                <div><Label className="text-xs">Trocar Foto do Áudio (Opcional)</Label><Input type="file" accept="image/*" onChange={e => setNovaFotoAudio(e.target.files[0])} /></div>
                <div className="flex justify-end gap-2"><Button variant="ghost" size="sm" onClick={handleCancel}><X className="w-4 h-4 mr-2" />Cancelar</Button><Button size="sm" onClick={handleSave}><Check className="w-4 h-4 mr-2" />Salvar Áudio</Button></div>
            </div>
        );
    }

    return (
        <div className="flex justify-between items-center p-2 bg-muted rounded">
            <div className="flex items-center gap-3">
                {audio.caminho_foto_audio && <img src={`${API_BASE_URL}/${audio.caminho_foto_audio}`} className="w-10 h-10 object-cover rounded-sm" />}
                <div className="flex-1">
                    <div className="font-medium">{audio.nome_audio}</div>
                    {audio.descricao && <div className="text-sm text-muted-foreground">{audio.descricao}</div>}
                </div>
            </div>
            <div className="flex gap-2 ml-2">
                <Button variant="outline" size="icon" onClick={() => onSetEditing(audio.id)}><Edit className="w-4 h-4" /></Button>
                <Button variant="destructive" size="icon" onClick={() => onRemoveAudio(audio.id)}><Trash2 className="w-4 h-4" /></Button>
            </div>
        </div>
    );
}

function UploadFotoForm({ onSubmit }) {
    const [nome, setNome] = useState('');
    const [arquivo, setArquivo] = useState(null);
    const handleSubmit = (e) => {
        e.preventDefault();
        if (!nome || !arquivo) return;
        const fd = new FormData();
        fd.append('nome', nome);
        fd.append('foto', arquivo);
        onSubmit(fd);
        setNome('');
        setArquivo(null);
        e.target.reset();
    };
    return (
        <Card>
            <CardHeader><CardTitle className="flex items-center gap-2"><Upload className="w-5 h-5" />Adicionar Nova Foto</CardTitle></CardHeader>
            <CardContent>
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div><Label htmlFor="nome">Nome da Pessoa</Label><Input id="nome" type="text" value={nome} onChange={(e) => setNome(e.target.value)} required /></div>
                        <div><Label htmlFor="foto">Arquivo da Foto</Label><Input id="foto" type="file" accept="image/*" onChange={(e) => setArquivo(e.target.files[0])} required /></div>
                    </div>
                    <Button type="submit" disabled={!nome || !arquivo}>Adicionar Foto</Button>
                </form>
            </CardContent>
        </Card>
    );
}

function UploadAudioForm({ fotoId, onSubmit }) {
    const [nomeAudio, setNomeAudio] = useState('');
    const [descricao, setDescricao] = useState('');
    const [arquivo, setArquivo] = useState(null);
    const [fotoAudioArquivo, setFotoAudioArquivo] = useState(null);
    const handleSubmit = (e) => {
        e.preventDefault();
        if (!nomeAudio || !arquivo) return;
        const fd = new FormData();
        fd.append('nome_audio', nomeAudio);
        fd.append('descricao', descricao);
        fd.append('audio', arquivo);
        if (fotoAudioArquivo) {
            fd.append('foto_audio', fotoAudioArquivo);
        }
        onSubmit(fotoId, fd);
        setNomeAudio('');
        setDescricao('');
        setArquivo(null);
        setFotoAudioArquivo(null);
        e.target.reset();
    };
    return (
        <form onSubmit={handleSubmit} className="space-y-3 p-3 bg-secondary rounded-lg">
            <h5 className="font-medium flex items-center gap-2"><Plus className="w-4 h-4" />Adicionar Áudio</h5>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
                <div><Label htmlFor={`audio-nome-${fotoId}`}>Nome do Áudio</Label><Input id={`audio-nome-${fotoId}`} type="text" value={nomeAudio} onChange={(e) => setNomeAudio(e.target.value)} required /></div>
                <div><Label htmlFor={`audio-desc-${fotoId}`}>Descrição</Label><Input id={`audio-desc-${fotoId}`} type="text" value={descricao} onChange={(e) => setDescricao(e.target.value)} /></div>
                <div><Label htmlFor={`audio-file-${fotoId}`}>Arquivo de Áudio</Label><Input id={`audio-file-${fotoId}`} type="file" accept="audio/*" onChange={(e) => setArquivo(e.target.files[0])} required /></div>
                <div><Label htmlFor={`audio-foto-file-${fotoId}`}>Foto do Áudio (Opcional)</Label><Input id={`audio-foto-file-${fotoId}`} type="file" accept="image/*" onChange={(e) => setFotoAudioArquivo(e.target.files[0])} /></div>
            </div>
            <Button type="submit" size="sm" disabled={!nomeAudio || !arquivo}>Adicionar Áudio</Button>
        </form>
    );
}

function App() {
  return (
    <ThemeApplier>
        <Router>
            <Routes>
                <Route path="/" element={<Gallery />} />
                <Route path="/admin" element={<AdminPanel />} />
                <Route path="/settings" element={<Settings />} />
                <Route path="/g/:username" element={<PublicGallery />} />
            </Routes>
        </Router>
    </ThemeApplier>
  );
}

export default App;
