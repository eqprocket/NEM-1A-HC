import React, { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

const Settings = () => {
  const [token, setToken] = useState(localStorage.getItem("token"));
  const [username, setUsername] = useState(localStorage.getItem("username"));
  const [galleryPassword, setGalleryPassword] = useState("");
  const [deletePassword, setDeletePassword] = useState("");
  const [message, setMessage] = useState("");
  const [quota, setQuota] = useState({ used: 0, limit: 1 });

  // Mock fetching quota - in real app would need an endpoint or return in user info
  // For now, let's assume we can get it from verify or user endpoint if we updated it.
  // The backend user endpoint is basic. Let's add a "me" endpoint or use verify.

  const handleSetGalleryPassword = async () => {
    try {
        const res = await fetch("/api/gallery-privacy", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${token}`
            },
            body: JSON.stringify({ password: galleryPassword })
        });
        const data = await res.json();
        setMessage(data.message);
    } catch(e) {
        setMessage("Erro ao atualizar senha.");
    }
  };

  const handleTakeout = async () => {
      window.open("/api/user/takeout?token=" + token, "_blank");
      // Note: Passing token in query param is not ideal for security but browser download needs it or we use fetch + blob.
      // Better: fetch blob and download.

      try {
        const response = await fetch("/api/user/takeout", {
            headers: { "Authorization": `Bearer ${token}` }
        });
        if(response.ok) {
            const blob = await response.blob();
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = "takeout.zip";
            document.body.appendChild(a);
            a.click();
            a.remove();
        } else {
            const d = await response.json();
            setMessage(d.erro || "Erro no download");
        }
      } catch(e) {
          setMessage("Erro de conexão");
      }
  };

  const handleDeleteAccount = async () => {
      try {
        const res = await fetch("/api/user/delete_account", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${token}`
            },
            body: JSON.stringify({ password: deletePassword })
        });
        const data = await res.json();
        if(res.ok) {
            alert(data.mensagem);
            localStorage.clear();
            window.location.href = "/";
        } else {
            setMessage(data.erro);
        }
      } catch(e) {
          setMessage("Erro ao deletar conta.");
      }
  };

  const copyShareLink = () => {
      const url = `${window.location.origin}/g/${username}`;
      navigator.clipboard.writeText(url);
      setMessage("Link copiado: " + url);
  };

  return (
    <div className="p-8 max-w-4xl mx-auto space-y-8">
      <h1 className="text-3xl font-bold">Configurações da Conta</h1>
      {message && <Alert><AlertTitle>Info</AlertTitle><AlertDescription>{message}</AlertDescription></Alert>}

      <Card>
        <CardHeader>
          <CardTitle>Compartilhamento</CardTitle>
          <CardDescription>Gerencie como outras pessoas veem sua galeria.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center space-x-4">
            <Button onClick={copyShareLink}>Copiar Link Público</Button>
            <span className="text-gray-500 text-sm">{window.location.origin}/g/{username}</span>
          </div>

          <div className="flex items-center space-x-4">
             <Input
                type="password"
                placeholder="Nova Senha da Galeria (deixe vazio para remover)"
                value={galleryPassword}
                onChange={e => setGalleryPassword(e.target.value)}
             />
             <Button onClick={handleSetGalleryPassword}>Atualizar Privacidade</Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Dados</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
            <Button onClick={handleTakeout} variant="outline">Baixar Backup Semanal (Takeout)</Button>
        </CardContent>
      </Card>

      <Card className="border-red-500">
        <CardHeader>
          <CardTitle className="text-red-500">Zona de Perigo</CardTitle>
        </CardHeader>
        <CardContent>
            <Dialog>
              <DialogTrigger asChild>
                <Button variant="destructive">Excluir Conta</Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Tem certeza?</DialogTitle>
                  <DialogDescription>
                    Esta ação é irreversível. Todos os seus dados serão apagados.
                  </DialogDescription>
                </DialogHeader>
                <Input
                    type="password"
                    placeholder="Confirme sua senha de login"
                    value={deletePassword}
                    onChange={e => setDeletePassword(e.target.value)}
                />
                <DialogFooter>
                  <Button variant="destructive" onClick={handleDeleteAccount}>Excluir Permanentemente</Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
        </CardContent>
      </Card>
    </div>
  );
};

export default Settings;
