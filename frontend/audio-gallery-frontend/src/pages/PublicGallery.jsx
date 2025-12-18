import React, { useState, useEffect } from "react";
import { useParams } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import AdComponent from "../components/AdComponent";

const PublicGallery = () => {
  const { username } = useParams();
  const [galleryData, setGalleryData] = useState(null);
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [requiresPassword, setRequiresPassword] = useState(false);

  const fetchGallery = async (pwd = "") => {
    try {
      const response = await fetch(`/api/public/user/${username}`, {
        method: "POST", // Changed to POST to send password securely
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ password: pwd }),
      });

      const data = await response.json();

      if (response.status === 401 && data.password_required) {
        setRequiresPassword(true);
        setError(data.error);
        return;
      }

      if (response.ok) {
        setGalleryData(data);
        setRequiresPassword(false);
        setError("");
      } else {
        setError(data.error || "Failed to load gallery");
      }
    } catch (err) {
      setError("Error connecting to server");
    }
  };

  useEffect(() => {
    fetchGallery();
  }, [username]);

  const handlePasswordSubmit = (e) => {
    e.preventDefault();
    fetchGallery(password);
  };

  if (requiresPassword && !galleryData) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-100">
        <Card className="w-[350px]">
          <CardHeader>
            <CardTitle>Galeria Protegida</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handlePasswordSubmit} className="space-y-4">
              <div>
                <Input
                  type="password"
                  placeholder="Senha da Galeria"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
              {error && <p className="text-sm text-red-500">{error}</p>}
              <Button type="submit" className="w-full">
                Acessar
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (error && !requiresPassword) return <div className="p-8 text-center text-red-500">{error}</div>;
  if (!galleryData) return <div className="p-8 text-center">Carregando...</div>;

  return (
    <div className="min-h-screen bg-black text-white p-8">
      <AdComponent adSlot="9876543210" />
      <h1 className="text-3xl font-bold mb-8 text-center">Galeria de {galleryData.user}</h1>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {galleryData.fotos.map((foto) => (
          <div key={foto.id} className="relative group">
            <img
              src={`/${foto.caminho_foto}`} // Assuming proxy or correct path
              alt={foto.nome}
              className="w-full h-64 object-cover rounded-lg"
            />
            <div className="absolute inset-0 bg-black bg-opacity-50 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center text-white">
              <h3 className="text-xl font-bold">{foto.nome}</h3>
              <p>{foto.audios.length} áudios</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default PublicGallery;
