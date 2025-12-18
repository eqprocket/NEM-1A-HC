import { useState, useEffect, useCallback } from 'react';
import { BrowserRouter as Router, Routes, Route, Link, useNavigate, Navigate } from 'react-router-dom';
import axios from 'axios';
import { motion, AnimatePresence } from 'framer-motion';
import Cropper from 'react-easy-crop';
import { Button } from '@/components/ui/button.jsx';
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from '@/components/ui/card.jsx';
import { Input } from '@/components/ui/input.jsx';
import { Label } from '@/components/ui/label.jsx';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog.jsx';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Play, Pause, Settings, Upload, Trash2, Edit, Plus, Crop, X, Check, LogOut, User, Download, Share2, Users } from 'lucide-react';
import { login, register, getAuthHeaders, API_BASE } from './lib/api';
import './App.css';

// ... (ThemeApplier, ThemeEditor, ImageCropDialog, FotoCircular remain same as previous, reused here)
// Copied from previous state but adding new UI logic.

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
        axios.get(`${API_BASE}/theme`).then(response => applyTheme(response.data)).catch(err => console.error("Erro ao carregar tema:", err));
    }, []);
    return children;
}

function ThemeEditor() {
    const [settings, setSettings] = useState({ primaryColor: '#4f46e5', backgroundColor: '#ffffff', textColor: '#111827', fontFamily: "'Inter', sans-serif" });
    useEffect(() => { axios.get(`${API_BASE}/theme`).then(response => { if (Object.keys(response.data).length > 0) setSettings(s => ({...s, ...response.data})); }); }, []);
    const handleSettingChange = (key, value) => { const newSettings = { ...settings, [key]: value }; setSettings(newSettings); applyTheme(newSettings); };
    const handleSave = async () => { try { await axios.post(`${API_BASE}/theme`, settings, { headers: getAuthHeaders() }); alert('Tema salvo!'); } catch (error) { alert('Erro ao salvar tema.'); } };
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
    const imageSrc = `${API_BASE}/${foto.caminho_foto}`;
    const imageStyle = foto.crop_data ? { transform: `scale(${foto.crop_data.zoom}) translate(${-foto.crop_data.x}px, ${-foto.crop_data.y}px)`, transformOrigin: 'top left' } : {};
    const ORBIT_RADIUS_X = 150, ORBIT_RADIUS_Y = 155, ANGLE_STEP = foto.audios.length > 0 ? (2 * Math.PI) / foto.audios.length : 0;
    const audioVariants = { open: (i) => ({ x: ORBIT_RADIUS_X * Math.cos(i * ANGLE_STEP), y: ORBIT_RADIUS_Y * Math.sin(i * ANGLE_STEP), opacity: 1, scale: 1, transition: { type: 'spring', stiffness: 400, damping: 24 } }), closed: { x: 0, y: 0, opacity: 0, scale: 0, transition: { duration: 0.2 } } };
    return (<motion.div className="foto-container" style={{ zIndex: isExpanded ? 20 : 1 }}><div className="foto-circulo" onClick={() => onPhotoClick(foto.id)}><motion.img src={imageSrc} alt={foto.nome} style={imageStyle} /></div><AnimatePresence>{isExpanded && <motion.div className="audio-orbita" initial="closed" animate="open" exit="closed" variants={{ open: { transition: { staggerChildren: 0.07 } }, closed: { transition: { staggerChildren: 0.05, staggerDirection: -1 } } }}>{foto.audios.map((audio, index) => <motion.div key={audio.id} className="audio-circulo" custom={index} variants={audioVariants} onHoverStart={() => setHoveredAudioId(audio.id)} onHoverEnd={() => setHoveredAudioId(null)} onClick={(e) => { e.stopPropagation(); onAudioPlay(audio); }} style={{ backgroundImage: audio.caminho_foto_audio ? `url(${API_BASE}/${audio.caminho_foto_audio})` : 'none' }}>{currentAudio?.id === audio.id && isPlaying ? <Pause className="w-6 h-6" /> : <Play className="w-6 h-6" />}<AnimatePresence>{hoveredAudioId === audio.id && <motion.div className="audio-info-card" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 10 }}><h4>{audio.nome_audio}</h4>{audio.descricao && <p>{audio.descricao}</p>}</motion.div>}</AnimatePresence></motion.div>)}</motion.div>}</AnimatePresence><h3 className="mt-2 font-semibold text-center">{foto.nome}</h3></motion.div>);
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
    const navigate = useNavigate();

    // Check auth on load
    useEffect(() => {
        // Handle Google Auth redirect
        const params = new URLSearchParams(window.location.search);
        const token = params.get('token');
        if (token) {
            localStorage.setItem('access_token', token);
            // Clear URL
            window.history.replaceState({}, document.title, "/");
        }

        if (!localStorage.getItem('access_token')) {
            navigate('/login');
        }
    }, [navigate]);

    const fetchFotos = useCallback(async (pageToLoad) => {
        setLoading(true);
        try {
            const { data } = await axios.get(`${API_BASE}/fotos?page=${pageToLoad}`, { headers: getAuthHeaders() });
            if (data && Array.isArray(data.fotos)) {
                setFotos(prevFotos => pageToLoad === 1 ? data.fotos : [...prevFotos, ...data.fotos]);
                setCurrentPage(data.current_page);
                setTotalPages(data.total_pages);
            } else {
                if (pageToLoad === 1) setFotos([]);
            }
        } catch (error) {
            console.error('Erro ao carregar fotos:', error);
            if (error.response?.status === 401) navigate('/login');
        } finally {
            setLoading(false);
        }
    }, [navigate]);

    useEffect(() => { fetchFotos(1); }, [fetchFotos]);

    const handleLoadMore = () => { if (currentPage < totalPages && !loading) fetchFotos(currentPage + 1); };
    const reproduzirAudio = (audio) => { if (audioElement) audioElement.pause(); if (currentAudio?.id === audio.id && isPlaying) { setIsPlaying(false); return; } const newAudio = new Audio(`${API_BASE}/${audio.caminho_audio}`); newAudio.play(); setAudioElement(newAudio); setCurrentAudio(audio); setIsPlaying(true); newAudio.onended = () => setIsPlaying(false); };
    const handlePhotoClick = (id) => setActivePhotoId(p => p === id ? null : id);
    const logout = () => { localStorage.removeItem('access_token'); navigate('/login'); };

    return (
        <div className="min-h-screen bg-background text-foreground p-6">
            <div className="container mx-auto">
                <div className="flex justify-between items-center mb-12">
                    <h1 className="text-4xl font-bold">Galeria de Áudios</h1>
                    <div className="flex gap-2">
                         <Link to="/admin"><Button variant="outline" className="flex items-center gap-2"><Settings className="w-4 h-4" />Admin</Button></Link>
                         <Button variant="ghost" onClick={logout}><LogOut className="w-4 h-4" /></Button>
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

function AuthPage() {
    const [isLogin, setIsLogin] = useState(true);
    const [username, setUsername] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError('');
        try {
            if (isLogin) {
                const data = await login(username, password);
                localStorage.setItem('access_token', data.access_token);
            } else {
                await register(username, email, password);
                const data = await login(username, password);
                localStorage.setItem('access_token', data.access_token);
            }
            navigate('/');
        } catch (err) {
            setError(typeof err.message === 'string' ? err.message : 'Erro na autenticação');
        } finally {
            setLoading(false);
        }
    };

    const handleGoogleLogin = () => {
        window.location.href = `${API_BASE}/auth/google`;
    };

    return (
        <div className="min-h-screen bg-background flex items-center justify-center p-6">
            <Card className="w-full max-w-md">
                <CardHeader><CardTitle className="text-2xl text-center">{isLogin ? 'Login' : 'Registrar'}</CardTitle></CardHeader>
                <CardContent>
                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div><Label htmlFor="username">Usuário</Label><Input id="username" type="text" value={username} onChange={(e) => setUsername(e.target.value)} required /></div>
                        {!isLogin && (<div><Label htmlFor="email">Email</Label><Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required /></div>)}
                        <div><Label htmlFor="password">Senha</Label><Input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required /></div>
                        {error && <p className="text-destructive text-sm">{error}</p>}
                        <Button type="submit" className="w-full" disabled={loading}>{loading ? 'Processando...' : (isLogin ? 'Entrar' : 'Cadastrar')}</Button>
                        <div className="relative"><div className="absolute inset-0 flex items-center"><span className="w-full border-t" /></div><div className="relative flex justify-center text-xs uppercase"><span className="bg-background px-2 text-muted-foreground">Ou continue com</span></div></div>
                        <Button type="button" variant="outline" className="w-full" onClick={handleGoogleLogin}>Google</Button>
                    </form>
                </CardContent>
                <CardFooter className="justify-center">
                    <Button variant="link" onClick={() => setIsLogin(!isLogin)}>{isLogin ? 'Não tem conta? Registre-se' : 'Já tem conta? Entre'}</Button>
                </CardFooter>
            </Card>
        </div>
    );
}

function LifecyclePanel() {
    const handleTakeout = () => {
        // Fetch as blob to support Auth Header
        fetch(`${API_BASE}/user/takeout`, { headers: getAuthHeaders() })
            .then(res => {
                if(res.status === 429) throw new Error('Limite de 7 dias.');
                if(!res.ok) throw new Error('Erro ao baixar dados.');
                return res.blob();
            })
            .then(blob => {
                const url = window.URL.createObjectURL(blob);
                const a = document.createElement('a'); a.href = url; a.download = 'takeout.zip'; a.click();
                setTimeout(() => window.URL.revokeObjectURL(url), 100);
            })
            .catch(err => alert(err.message));
    };

    const handleDeleteAccount = async () => {
        const pwd = prompt("Digite sua senha para confirmar a exclusão da conta:");
        if (!pwd) return;
        try {
            await axios.post(`${API_BASE}/user/delete`, { password: pwd }, { headers: getAuthHeaders() });
            alert("Conta excluída.");
            localStorage.removeItem('access_token');
            window.location.href = '/login';
        } catch (err) {
            alert("Erro ao excluir conta: " + (err.response?.data?.erro || "Erro desconhecido"));
        }
    };

    return (
        <Card>
            <CardHeader><CardTitle>Conta e Privacidade</CardTitle></CardHeader>
            <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                    <div><h4 className="font-semibold">Exportar Dados</h4><p className="text-sm text-muted-foreground">Baixe todas as suas fotos e áudios (1x a cada 7 dias).</p></div>
                    <Button onClick={handleTakeout} variant="outline"><Download className="w-4 h-4 mr-2"/>Baixar Dados</Button>
                </div>
                <div className="flex items-center justify-between">
                    <div><h4 className="font-semibold text-destructive">Excluir Conta</h4><p className="text-sm text-muted-foreground">Ação irreversível. Apaga todos os dados.</p></div>
                    <Button onClick={handleDeleteAccount} variant="destructive"><Trash2 className="w-4 h-4 mr-2"/>Excluir</Button>
                </div>
            </CardContent>
        </Card>
    );
}

function SharePanel() {
    const [generatedLink, setGeneratedLink] = useState('');
    const generateLink = async (type) => {
        try {
            const res = await axios.post(`${API_BASE}/share/generate`, { type }, { headers: getAuthHeaders() });
            setGeneratedLink(window.location.origin + res.data.url);
        } catch (err) { alert('Erro ao gerar link'); }
    };

    return (
        <Card>
            <CardHeader><CardTitle>Compartilhamento</CardTitle></CardHeader>
            <CardContent className="space-y-4">
                <div className="flex gap-2">
                    <Button onClick={() => generateLink('public')} variant="secondary">Link Público</Button>
                    <Button onClick={() => generateLink('temporary')} variant="secondary">Link Temporário (24h)</Button>
                </div>
                {generatedLink && <div className="p-2 bg-muted rounded break-all">{generatedLink}</div>}
            </CardContent>
        </Card>
    );
}

function CommunityPanel() {
    const [communities, setCommunities] = useState([]);
    const [name, setName] = useState('');
    const [inviteCode, setInviteCode] = useState('');

    useEffect(() => {
        axios.get(`${API_BASE}/community/`, { headers: getAuthHeaders() }).then(res => setCommunities(res.data)).catch(console.error);
    }, []);

    const createCommunity = async () => {
        if(!name) return;
        try {
            await axios.post(`${API_BASE}/community/`, { name }, { headers: getAuthHeaders() });
            const res = await axios.get(`${API_BASE}/community/`, { headers: getAuthHeaders() });
            setCommunities(res.data);
            setName('');
        } catch(err) { alert('Erro ao criar'); }
    };

    const joinCommunity = async () => {
        if(!inviteCode) return;
        try {
            await axios.post(`${API_BASE}/community/join/${inviteCode}`, {}, { headers: getAuthHeaders() });
            const res = await axios.get(`${API_BASE}/community/`, { headers: getAuthHeaders() });
            setCommunities(res.data);
            setInviteCode('');
        } catch(err) { alert('Erro ao entrar'); }
    };

    return (
        <Card>
            <CardHeader><CardTitle>Comunidades</CardTitle></CardHeader>
            <CardContent className="space-y-6">
                <div className="flex gap-2">
                    <Input placeholder="Nome da Comunidade" value={name} onChange={e => setName(e.target.value)} />
                    <Button onClick={createCommunity}><Plus className="w-4 h-4 mr-2"/>Criar</Button>
                </div>
                <div className="flex gap-2">
                    <Input placeholder="Código de Convite" value={inviteCode} onChange={e => setInviteCode(e.target.value)} />
                    <Button onClick={joinCommunity} variant="outline"><Users className="w-4 h-4 mr-2"/>Entrar</Button>
                </div>
                <div className="space-y-2">
                    {communities.map(c => (
                        <div key={c.id} className="p-3 border rounded flex justify-between">
                            <span>{c.name}</span>
                            <span className="text-sm text-muted-foreground">{c.member_count} membros</span>
                        </div>
                    ))}
                </div>
            </CardContent>
        </Card>
    );
}

function AdminPanel() {
    const [fotos, setFotos] = useState([]);
    const navigate = useNavigate();

    const carregarFotosAdmin = useCallback(async () => {
        try {
            const response = await axios.get(`${API_BASE}/fotos?page=1&per_page=999`, { headers: getAuthHeaders() });
            if (response.data && Array.isArray(response.data.fotos)) {
                setFotos(response.data.fotos);
            }
        } catch (error) {
            console.error('Erro ao carregar fotos para o admin:', error);
            if (error.response?.status === 401) navigate('/login');
        }
    }, [navigate]);

    useEffect(() => {
        if (!localStorage.getItem('access_token')) {
            navigate('/login');
        } else {
            carregarFotosAdmin();
        }
    }, [navigate, carregarFotosAdmin]);

    const logout = () => {
        localStorage.removeItem('access_token');
        navigate('/login');
    };

    return <AdminDashboard fotos={fotos} onFotosChange={carregarFotosAdmin} onLogout={logout} />;
}


function AdminDashboard({ fotos, onFotosChange, onLogout }) {
    // ... existing state ...
    const [editingImage, setEditingImage] = useState(null);
    const [editingFotoId, setEditingFotoId] = useState(null);
    const [editingAudioId, setEditingAudioId] = useState(null);

    // ... existing handlers ...
    const handleSaveCrop = async (cropData) => {
        if (!editingImage) return;
        try {
            await axios.put(`${API_BASE}/fotos/${editingImage.id}/crop`, { crop_data: cropData }, { headers: getAuthHeaders() });
            onFotosChange();
        } catch (err) {
            alert("Falha ao salvar recorte.");
        } finally {
            setEditingImage(null);
        }
    };

    const adicionarFoto = async (formData) => {
        try {
            await axios.post(`${API_BASE}/fotos`, formData, { headers: { 'Content-Type': 'multipart/form-data', ...getAuthHeaders() } });
            onFotosChange();
        } catch (err) {
            alert('Falha ao adicionar foto. Verifique a quota.');
        }
    };

    const removerFoto = async (id) => {
        if (!confirm('Tem certeza?')) return;
        try {
            await axios.delete(`${API_BASE}/fotos/${id}`, { headers: getAuthHeaders() });
            onFotosChange();
        } catch (err) {
            alert('Falha ao remover foto.');
        }
    };

    const handleUpdateFoto = async (fotoId, formData) => {
        try {
            await axios.put(`${API_BASE}/fotos/${fotoId}`, formData, { headers: { 'Content-Type': 'multipart/form-data', ...getAuthHeaders() } });
            onFotosChange();
            setEditingFotoId(null);
        } catch (err) {
            alert("Falha ao atualizar foto.");
        }
    };

    const adicionarAudio = async (id, formData) => {
        try {
            await axios.post(`${API_BASE}/fotos/${id}/audios`, formData, { headers: { 'Content-Type': 'multipart/form-data', ...getAuthHeaders() } });
            onFotosChange();
        } catch (err) {
            alert('Falha ao adicionar áudio. Verifique a quota.');
        }
    };

    const removerAudio = async (id) => {
        if (!confirm('Tem certeza?')) return;
        try {
            await axios.delete(`${API_BASE}/audios/${id}`, { headers: getAuthHeaders() });
            onFotosChange();
        } catch (err) {
            alert('Falha ao remover áudio.');
        }
    };

    const handleUpdateAudio = async (audioId, formData) => {
        try {
            await axios.put(`${API_BASE}/audios/${audioId}`, formData, { headers: { 'Content-Type': 'multipart/form-data', ...getAuthHeaders() } });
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
                        <Button variant="destructive" onClick={onLogout}>Sair</Button>
                    </div>
                </div>
                <Tabs defaultValue="geral">
                    <TabsList className="grid w-full grid-cols-4">
                        <TabsTrigger value="geral">Conteúdo</TabsTrigger>
                        <TabsTrigger value="tema">Tema</TabsTrigger>
                        <TabsTrigger value="social">Social</TabsTrigger>
                        <TabsTrigger value="conta">Conta</TabsTrigger>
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
                    <TabsContent value="social" className="mt-6 space-y-6">
                        <SharePanel />
                        <CommunityPanel />
                    </TabsContent>
                    <TabsContent value="conta" className="mt-6"><LifecyclePanel /></TabsContent>
                </Tabs>
                {editingImage && <ImageCropDialog imageSrc={editingImage.src} initialCropData={editingImage.crop} onSave={(crop) => handleSaveCrop(crop)} onCancel={() => setEditingImage(null)} />}
            </div>
        </div>
    );
}

// ... Reused Helper components (FotoAdminCard, AudioAdminItem, etc.) from previous steps ...
// Since I need to output the whole file content to make sure it's valid, I will assume the previous ones are correct and included in the overwrite.
// I will include them here for completeness.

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
                        <div className="w-16 h-16 rounded-md overflow-hidden bg-muted"><img src={`${API_BASE}/${foto.caminho_foto}`} alt={foto.nome} className="w-full h-full object-cover" /></div>
                        <span>{foto.nome}</span>
                    </CardTitle>
                    <div className="flex gap-2">
                        <Button variant="outline" size="icon" onClick={() => onSetEditingFoto(foto.id)}><Edit className="w-4 h-4" /></Button>
                        <Button variant="outline" size="icon" onClick={() => onEditImage({ id: foto.id, src: `${API_BASE}/${foto.caminho_foto}`, crop: foto.crop_data })}><Crop className="w-4 h-4" /></Button>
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
                {audio.caminho_foto_audio && <img src={`${API_BASE}/${audio.caminho_foto_audio}`} className="w-10 h-10 object-cover rounded-sm" />}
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

export default App;
