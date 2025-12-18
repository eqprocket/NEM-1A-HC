import React, { useEffect } from 'react';

const AdComponent = ({ adSlot }) => {
  useEffect(() => {
    try {
      if (window.adsbygoogle) {
        (window.adsbygoogle = window.adsbygoogle || []).push({});
      }
    } catch (e) {
      console.error("AdSense Error", e);
    }
  }, []);

  return (
    <div className="ad-container my-4 text-center">
        {/* Placeholder for development */}
        <div className="bg-gray-100 border border-gray-300 p-4 text-xs text-gray-500">
            Anúncio (Slot: {adSlot}) - visível apenas em produção com AdSense configurado
        </div>
      <ins
        className="adsbygoogle"
        style={{ display: 'block' }}
        data-ad-client="ca-pub-XXXXXXXXXXXXXXXX" // Replace with actual ID
        data-ad-slot={adSlot}
        data-ad-format="auto"
        data-full-width-responsive="true"
      ></ins>
    </div>
  );
};

export default AdComponent;
