import React, { useState, useRef, useEffect } from 'react';
import { ArrowLeft, Upload, Camera, Sparkles, X, RefreshCw, Check, Shield } from 'lucide-react';
import { Item } from '../App';
import { Input } from './ui/input';
import { Textarea } from './ui/textarea';
import { Button } from './ui/button';
import { Label } from './ui/label';
import { User } from '../App';
import { AlertTriangle, Gem } from 'lucide-react';

interface AddItemViewProps {
  user: User;
  itemsCount: number;
  onBack: () => void;
  onSave: (item: Item) => Promise<void> | void;
  existingItem?: Item;
}

export function AddItemView({ user, itemsCount, onBack, onSave, existingItem }: AddItemViewProps) {
  const isEditing = !!existingItem;

  const [formData, setFormData] = useState({
    name: existingItem?.name || '',
    category: existingItem?.category || '',
    description: existingItem?.description || '',
    quantity: existingItem ? String(existingItem.quantity) : '1',
    price: existingItem ? String(existingItem.price || 0) : '0',
  });

  const [maxItems, setMaxItems] = useState<number>(() => {
    // optimistic fallback
    return user.subscriptionTier === 'premium' ? 100 : 5;
  });

  useEffect(() => {
    let mounted = true;
    import('../api/subscriptions').then(({ getSubscriptionTier }) => {
      getSubscriptionTier(user.subscriptionTier || 'free')
        .then((cfg) => {
          if (mounted && cfg?.maxItems) setMaxItems(cfg.maxItems);
        })
        .catch(() => {
          // ignore - keep fallback
        });
    });
    return () => {
      mounted = false;
    };
  }, [user.subscriptionTier]);

  const isLimitReached = !isEditing && itemsCount >= maxItems;
  const [imageUrl, setImageUrl] = useState(existingItem?.image || '');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showCamera, setShowCamera] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [isCameraReady, setIsCameraReady] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const categories = ['Tools', 'Events', 'Photography', 'Electronics', 'Garden', 'Outdoor', 'Sports'];

  // --- Gallery / File Picker ---
  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      setImageUrl(ev.target?.result as string);
    };
    reader.readAsDataURL(file);
    // Reset input so the same file can be re-selected
    e.target.value = '';
  };

  // --- Camera ---
  const openCamera = async () => {
    setCameraError('');
    setShowCamera(true);
    setIsCameraReady(false);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } },
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.onloadedmetadata = () => setIsCameraReady(true);
      }
    } catch (err: any) {
      setCameraError('Camera not available. Please upload a photo instead.');
    }
  };

  const closeCamera = () => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setShowCamera(false);
    setIsCameraReady(false);
    setCameraError('');
  };

  const capturePhoto = () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext('2d')?.drawImage(video, 0, 0);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
    setImageUrl(dataUrl);
    closeCamera();
  };

  // --- Submit ---
  const handleSubmit = async () => {
    // Image is optional; allow creating items without a photo
    if (!formData.name || !formData.category || !formData.description || isSubmitting) return;
    if (!isEditing && isLimitReached) {
      // defensive: block submission if client-side limit reached
      console.warn('Item creation blocked: subscription limit reached');
      return;
    }
    setIsSubmitting(true);
    try {
      const itemData: Item = {
        id: existingItem?.id || crypto.randomUUID(),
        ownerId: existingItem?.ownerId || user.id,
        ownerName: existingItem?.ownerName || user.displayName || '',
        createdAt: existingItem?.createdAt || new Date().toISOString(),
        ...existingItem,
        name: formData.name,
        category: formData.category,
        description: formData.description,
        image: imageUrl,
        available: existingItem?.available !== undefined ? existingItem.available : true,
        quantity: parseInt(formData.quantity) || 1,
        price: parseFloat(formData.price) || 0,
      } as Item;
      await onSave(itemData);
    } catch (err) {
      console.error('Failed to save item:', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const isValid = formData.name && formData.category && formData.description;

  // --- Camera Modal Overlay ---
  if (showCamera) {
    return (
      <div className="fixed inset-0 z-50 bg-black flex flex-col">
        <div className="flex items-center justify-between p-4 bg-black/80">
          <h2 className="text-white font-semibold">Take Photo</h2>
          <button onClick={closeCamera} className="text-white hover:text-gray-300 p-1">
            <X className="w-6 h-6" />
          </button>
        </div>

        {cameraError ? (
          <div className="flex-1 flex flex-col items-center justify-center p-6 text-center">
            <Camera className="w-16 h-16 text-gray-500 mb-4" />
            <p className="text-white mb-6">{cameraError}</p>
            <Button onClick={closeCamera} variant="outline" className="text-white border-white hover:bg-white/10">
              Go Back
            </Button>
          </div>
        ) : (
          <>
            <div className="flex-1 relative min-h-0 overflow-hidden">
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="w-full h-full object-cover"
              />
              {!isCameraReady && (
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="w-10 h-10 border-4 border-white border-t-transparent rounded-full animate-spin" />
                </div>
              )}
            </div>
            <canvas ref={canvasRef} className="hidden" />
            <div className="p-6 bg-black flex items-center justify-center gap-8">
              <button onClick={closeCamera} className="text-gray-400 hover:text-white">
                <X className="w-8 h-8" />
              </button>
              <button
                onClick={capturePhoto}
                disabled={!isCameraReady}
                className="w-20 h-20 rounded-full bg-white border-4 border-gray-400 hover:bg-gray-100 disabled:opacity-50 transition-all active:scale-95"
              />
              <button onClick={openCamera} className="text-gray-400 hover:text-white">
                <RefreshCw className="w-8 h-8" />
              </button>
            </div>
          </>
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-gradient-to-br from-blue-50 via-slate-50 to-indigo-50">
      {/* Header */}
      <div className="relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-to-br from-blue-400 to-indigo-500 rounded-full blur-3xl opacity-20 -translate-y-20 translate-x-20" />
        <div className="relative bg-gradient-to-br from-blue-600 via-blue-700 to-indigo-700 text-white p-6 shadow-lg">
          <div className="flex items-center gap-3">
            <button onClick={onBack} className="hover:bg-white/20 rounded-full p-2 transition-all active:scale-95">
              <ArrowLeft className="w-6 h-6" />
            </button>
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-1">
                <Sparkles className="w-5 h-5 text-cyan-300" />
                <h1 className="text-white">
                  {isEditing ? 'Edit Item' : 'Share Something Special'}
                </h1>
              </div>
              <p className="text-blue-100 text-sm">
                {isEditing ? 'Update your listing details' : 'List an item to lend to your community'}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Form */}
      <div className="flex-1 overflow-y-auto p-4 space-y-5">
        {/* Limit Warning */}
        {isLimitReached && (
          <div className="bg-red-50 border-2 border-red-200 rounded-3xl p-4 flex gap-3 animate-pulse">
            <AlertTriangle className="w-6 h-6 text-red-600 flex-shrink-0" />
            <div>
              <p className="text-sm font-bold text-red-900">Item Limit Reached</p>
              <p className="text-xs text-red-800 mb-2">
                Your current plan ({user.subscriptionTier || 'Free'}) allows a maximum of {maxItems} items.
              </p>
              <Button size="sm" className="bg-red-600 hover:bg-red-700 text-white h-8 text-xs">
                <Gem className="w-3 h-3 mr-1" /> Upgrade to List More
              </Button>
            </div>
          </div>
        )}

        {/* Relational Vetting Disclaimer */}
        <div className="bg-blue-50 border border-blue-100 rounded-2xl p-3 flex gap-2">
          <Shield className="w-4 h-4 text-blue-500 mt-0.5" />
          <p className="text-[10px] text-blue-800 leading-tight">
            <strong>Relational Vetting:</strong> Users are responsible for vetting each other. App creators do not verify user identities or item quality.
          </p>
        </div>
        {/* Hidden file input */}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={handleFileSelect}
        />

        {/* Image Upload */}
        <div>
          <Label className="mb-3 block text-gray-700">Item Photo *</Label>
          <div className={`border-2 border-dashed rounded-3xl overflow-hidden transition-all ${
            imageUrl ? 'border-blue-300 shadow-lg' : 'border-gray-300'
          }`}>
            {imageUrl ? (
              <div className="relative group">
                <img src={imageUrl} alt="Item" className="w-full h-56 object-cover" />
                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-4">
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    className="bg-white/90 rounded-full px-4 py-2 text-sm font-medium text-gray-800 flex items-center gap-2 hover:bg-white"
                  >
                    <Upload className="w-4 h-4" /> Gallery
                  </button>
                  <button
                    onClick={openCamera}
                    className="bg-white/90 rounded-full px-4 py-2 text-sm font-medium text-gray-800 flex items-center gap-2 hover:bg-white"
                  >
                    <Camera className="w-4 h-4" /> Camera
                  </button>
                </div>
              </div>
            ) : (
              <div className="h-56 flex flex-col items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-50 gap-4">
                <p className="text-sm text-gray-500 font-medium">Add a photo of your item</p>
                <div className="flex gap-3">
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    className="flex items-center gap-2 bg-white border border-gray-200 rounded-2xl px-5 py-3 text-sm text-gray-700 shadow-sm hover:shadow-md hover:border-blue-300 transition-all"
                  >
                    <Upload className="w-4 h-4 text-blue-600" />
                    Upload Photo
                  </button>
                  <button
                    onClick={openCamera}
                    className="flex items-center gap-2 bg-blue-600 rounded-2xl px-5 py-3 text-sm text-white shadow-sm hover:bg-blue-700 transition-all"
                  >
                    <Camera className="w-4 h-4" />
                    Take Photo
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Item Name */}
        <div>
          <Label htmlFor="name" className="mb-2 block text-gray-700">
            Item Name *
          </Label>
          <Input
            id="name"
            type="text"
            placeholder="e.g., Power Drill, Camera Kit"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            className="w-full rounded-2xl border-gray-300 focus:border-blue-400 focus:ring-blue-400"
          />
        </div>

        {/* Category */}
        <div>
          <Label className="mb-3 block text-gray-700">Category *</Label>
          <div className="grid grid-cols-2 gap-2">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setFormData({ ...formData, category: cat })}
                className={`px-4 py-3 rounded-2xl border-2 transition-all ${
                  formData.category === cat
                    ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white border-blue-600 shadow-lg'
                    : 'bg-white text-gray-700 border-gray-200 hover:border-blue-300 hover:shadow-md'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Quantity */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <Label htmlFor="quantity" className="mb-2 block text-gray-700">
              Quantity
            </Label>
            <Input
              id="quantity"
              type="number"
              min="1"
              placeholder="1"
              value={formData.quantity}
              onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
              className="w-full rounded-2xl border-gray-300 focus:border-blue-400 focus:ring-blue-400"
            />
          </div>
          <div>
            <Label htmlFor="price" className="mb-2 block text-gray-700">
              Daily Price (R)
            </Label>
            <Input
              id="price"
              type="number"
              min="0"
              placeholder="0"
              value={formData.price}
              onChange={(e) => setFormData({ ...formData, price: e.target.value })}
              className="w-full rounded-2xl border-gray-300 focus:border-blue-400 focus:ring-blue-400"
            />
          </div>
        </div>

        {/* Description */}
        <div>
          <Label htmlFor="description" className="mb-2 block text-gray-700">
            Description *
          </Label>
          <Textarea
            id="description"
            placeholder="Describe your item, its condition, and any included accessories..."
            value={formData.description}
            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            className="w-full min-h-[120px] rounded-2xl border-gray-300 focus:border-blue-400 focus:ring-blue-400"
          />
        </div>

        {/* Lending Guidelines */}
        <div className="bg-gradient-to-br from-blue-50 to-indigo-50 border-2 border-blue-200 rounded-3xl p-5 shadow-lg">
          <div className="flex items-center gap-2 mb-3">
            <div className="bg-gradient-to-br from-blue-400 to-indigo-500 rounded-xl p-2">
              <Check className="w-5 h-5 text-white" />
            </div>
            <h3 className="text-blue-900">How Lending Works</h3>
          </div>
          <ul className="space-y-3">
            <li className="flex items-start gap-3">
              <div className="bg-blue-500 rounded-full p-1 mt-0.5 flex-shrink-0">
                <svg className="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                </svg>
              </div>
              <span className="text-sm text-blue-800 leading-relaxed">All transactions require photo evidence at handover and return</span>
            </li>
            <li className="flex items-start gap-3">
              <div className="bg-blue-500 rounded-full p-1 mt-0.5 flex-shrink-0">
                <svg className="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                </svg>
              </div>
              <span className="text-sm text-blue-800 leading-relaxed">GPS location is automatically captured for verification</span>
            </li>
            <li className="flex items-start gap-3">
              <div className="bg-blue-500 rounded-full p-1 mt-0.5 flex-shrink-0">
                <svg className="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                </svg>
              </div>
              <span className="text-sm text-blue-800 leading-relaxed">You can negotiate terms directly in the chat</span>
            </li>
          </ul>
        </div>

        {/* Privacy Notice */}
        <div className="bg-gradient-to-br from-green-50 to-emerald-50 border-2 border-green-200 rounded-3xl p-5 shadow-lg">
          <div className="flex items-center gap-2 mb-3">
            <div className="bg-gradient-to-br from-green-400 to-emerald-500 rounded-xl p-2">
              <Shield className="w-5 h-5 text-white" />
            </div>
            <h3 className="text-green-900">Your Privacy is Protected</h3>
          </div>
          <ul className="space-y-3">
            <li className="flex items-start gap-3">
              <div className="bg-green-500 rounded-full p-1 mt-0.5 flex-shrink-0">
                <svg className="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                </svg>
              </div>
              <span className="text-sm text-green-800 leading-relaxed">Your real name is never shown to borrowers</span>
            </li>
            <li className="flex items-start gap-3">
              <div className="bg-green-500 rounded-full p-1 mt-0.5 flex-shrink-0">
                <svg className="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                </svg>
              </div>
              <span className="text-sm text-green-800 leading-relaxed">You control what contact information to share</span>
            </li>
            <li className="flex items-start gap-3">
              <div className="bg-green-500 rounded-full p-1 mt-0.5 flex-shrink-0">
                <svg className="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                </svg>
              </div>
              <span className="text-sm text-green-800 leading-relaxed">All chats are secure and encrypted</span>
            </li>
          </ul>
        </div>
      </div>

      {/* Bottom Action */}
      <div className="border-t bg-white/80 backdrop-blur-sm p-4" style={{ paddingBottom: 'calc(1rem + env(safe-area-inset-bottom))' }}>
        <button
          onClick={handleSubmit}
          disabled={!isValid || isSubmitting || isLimitReached}
          className={`w-full py-4 rounded-2xl transition-all shadow-lg ${
            isValid && !isSubmitting && !isLimitReached
              ? 'bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white active:scale-95'
              : 'bg-gray-200 text-gray-400 cursor-not-allowed'
          }`}
        >
          <span className="flex items-center justify-center gap-2">
            {isSubmitting ? (
              <>
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                <span>{isEditing ? 'Saving Changes...' : 'Adding to Your Collection...'}</span>
              </>
            ) : (
              <>
                <Sparkles className="w-5 h-5" />
                <span>{isEditing ? 'Save Changes' : 'Add Item to Your Collection'}</span>
              </>
            )}
          </span>
        </button>
      </div>
    </div>
  );
}