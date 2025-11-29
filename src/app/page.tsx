"use client"

import { useState, useEffect } from "react"
import { Shirt, Footprints as Shoe, User, ArrowRight, X, Loader2, CloudUpload, Trash2 } from "lucide-react"
import { cn, dataURLtoFile } from "@/lib/utils"

// Icon mapping for our categories
type Category = "jacket" | "shirt" | "pants" | "shoes"

interface ClothingItem {
  file: File //file 
  preview: string
}

interface HistoryItem {
  id: string
  generatedImage: string
  items: Record<Category, { preview: string; name: string } | null>
  timestamp: number
}

export default function Home() {
  const [items, setItems] = useState<Record<Category, ClothingItem | null>>({
    jacket: null,
    shirt: null,
    pants: null,
    shoes: null,
  })
  
  const [isGenerating, setIsGenerating] = useState(false)
  const [generatedImage, setGeneratedImage] = useState<string | null>(null)
  const [history, setHistory] = useState<HistoryItem[]>([])

  useEffect(() => {
    const saved = localStorage.getItem('fitcheck_history')
    if (saved) {
      try {
        const parsed = JSON.parse(saved)
        // Handle migration from old string[] format
        if (Array.isArray(parsed) && parsed.length > 0 && typeof parsed[0] === 'string') {
          const migrated = parsed.map((img: string) => ({
            id: Math.random().toString(36).substring(7),
            generatedImage: img,
            items: { jacket: null, shirt: null, pants: null, shoes: null },
            timestamp: Date.now()
          }))
          setHistory(migrated)
        } else {
          setHistory(parsed)
        }
      } catch (e) {
        console.error("Failed to parse history", e)
      }
    }
  }, [])

  const addToHistory = (imageData: string) => {
    const newItem: HistoryItem = {
      id: Date.now().toString(),
      generatedImage: imageData,
      items: {
        jacket: items.jacket ? { preview: items.jacket.preview, name: items.jacket.file.name } : null,
        shirt: items.shirt ? { preview: items.shirt.preview, name: items.shirt.file.name } : null,
        pants: items.pants ? { preview: items.pants.preview, name: items.pants.file.name } : null,
        shoes: items.shoes ? { preview: items.shoes.preview, name: items.shoes.file.name } : null,
      },
      timestamp: Date.now(),
    }

    setHistory(prev => {
      const newHistory = [newItem, ...prev].slice(0, 10)
      try {
        localStorage.setItem('fitcheck_history', JSON.stringify(newHistory))
      } catch (e) {
        console.error("Failed to save history", e)
      }
      return newHistory
    })
  }

  const handleDrop = (e: React.DragEvent, category: Category) => {
    e.preventDefault()
    e.stopPropagation()
    
    const file = e.dataTransfer.files?.[0]
    if (file && file.type.startsWith("image/")) {
      const reader = new FileReader()
      reader.onload = (event) => {
        setItems((prev) => ({
          ...prev,
          [category]: {
            file,
            preview: event.target?.result as string,
          },
        }))
      }
      reader.readAsDataURL(file)
    }
  }

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
  }

  const handleVisualize = async () => {
    
    // Check if at least one item is uploaded
    const hasItems = Object.values(items).some((item) => item !== null)
    if (!hasItems) {
      alert("Please upload at least one article of clothing!")
      return
    }

    setIsGenerating(true)
    
    try {
      const formData = new FormData()
      
      // Append all uploaded items
      Object.entries(items).forEach(([category, item]) => {
        if (item?.file) {
          formData.append(category, item.file)
        }
      })

      // Call our new API route
      const response = await fetch("/api/visualize", {
        method: "POST",
        body: formData,
      })
      
      if (!response.ok) throw new Error("Failed to generate")
      
      const data = await response.json()
      
      if(!data.image) {
        alert("No image generated")
        return
      }
      
      if (data.image) {
        console.log(data.image)
        const fullImageUrl = `data:image/jpeg;base64,${data.image}`
        setGeneratedImage(fullImageUrl)
        addToHistory(fullImageUrl)
      }

      if (data.message) {
        console.log(data.message)
      }
      
    } catch (error) {
      console.error(error)
      alert("Something went wrong generating the visualization.")
    } finally {
      setIsGenerating(false)
    }
  }

  const clearItem = (category: Category) => {
    setItems((prev) => ({ ...prev, [category]: null }))
  }

  // Custom Pants Icon since Lucide doesn't have a great one
  const PantsIcon = ({ size = 24, className }: { size?: number, className?: string }) => (
    <svg 
      xmlns="http://www.w3.org/2000/svg" 
      width={size} 
      height={size} 
      viewBox="0 0 24 24" 
      fill="none" 
      stroke="currentColor" 
      strokeWidth="2" 
      strokeLinecap="round" 
      strokeLinejoin="round" 
      className={className}
    >
      <path d="M4 4h16v4l-2 14h-4l-2-6-2 6H6L4 8V4z" />
    </svg>
  )

  const restoreHistory = (item: HistoryItem) => {
    setGeneratedImage(item.generatedImage)
    
    const newItems: Record<Category, ClothingItem | null> = {
      jacket: null,
      shirt: null,
      pants: null,
      shoes: null
    }

    ;(Object.keys(item.items) as Category[]).forEach(category => {
      const savedItem = item.items[category]
      if (savedItem) {
        newItems[category] = {
          file: dataURLtoFile(savedItem.preview, savedItem.name),
          preview: savedItem.preview
        }
      }
    })
    
    setItems(newItems)
  }

  const clearHistory = () => {
    if (confirm('Are you sure you want to clear your history?')) {
      setHistory([])
      localStorage.removeItem('fitcheck_history')
    }
  }

  return (
    <main className="min-h-screen bg-neutral-50 flex flex-col items-center py-12 px-4">
      <div className="max-w-5xl w-full bg-white rounded-3xl shadow-xl overflow-hidden flex flex-col md:flex-row min-h-[600px]">
        
        {/* Left Side: The Drop Zones */}
        <div className="w-full md:w-1/3 bg-neutral-100 p-8 flex flex-col gap-6 border-r border-neutral-200">
          <div>
            <h1 className="text-2xl font-bold text-neutral-900">
              mi<span className="italic text-blue-600 font-serif">x</span>fit
            </h1>
            <p className="text-sm text-neutral-500 mt-2">
              Drag and drop your clothing items onto the icons below.
            </p>
          </div>

          {/* Drop Zones */}
          <div className="flex flex-col gap-4 flex-1">
            {(Object.keys(items) as Category[]).map((category) => (
              <div
                key={category}
                onDrop={(e) => handleDrop(e, category)}
                onDragOver={handleDragOver}
                className={cn(
                  "relative group flex items-center gap-4 p-4 rounded-xl border-2 border-dashed transition-all cursor-pointer",
                  items[category] 
                    ? "border-blue-500 bg-blue-50" 
                    : "border-neutral-300 hover:border-neutral-400 bg-white"
                )}
              >
                <div className={cn(
                  "w-12 h-12 rounded-full flex items-center justify-center shrink-0 transition-colors",
                  items[category] ? "bg-blue-500 text-white" : "bg-neutral-200 text-neutral-500"
                )}>
                   {category === 'jacket' && <User size={20} />}
                   {category === 'shirt' && <Shirt size={20} />}
                   {category === 'pants' && <PantsIcon size={20} />}
                   {category === 'shoes' && <Shoe size={20} />}
                </div>

                <div className="flex-1 min-w-0 z-10">
                  <p className="text-sm font-medium capitalize text-neutral-900">{category}</p>
                  <p className="text-xs text-neutral-500 truncate">
                    {items[category] ? items[category]?.file.name : "Drop image here"}
                  </p>
                </div>

                {items[category] ? (
                  <button 
                    onClick={() => clearItem(category)}
                    className="p-2 hover:bg-blue-100 rounded-full text-blue-600 z-20"
                  >
                    <X size={16} />
                  </button>
                ) : (
                  <CloudUpload className="text-neutral-300" size={20} />
                )}

                {/* Preview Image Overlay */}
                {items[category] && (
                  <div className="absolute right-14 top-1/2 -translate-y-1/2 w-10 h-10 rounded overflow-hidden border border-blue-200 bg-white">
                     <img src={items[category]?.preview} alt={category} className="w-full h-full object-cover" />
                  </div>
                )}
                
                {/* Invisible file input for clicking (optional, but good for UX) */}
                <input 
                   type="file" 
                   accept="image/*"
                   className="absolute inset-0 opacity-0 cursor-pointer z-0"
                   onChange={(e) => {
                     const file = e.target.files?.[0];
                     if (file) {
                       const reader = new FileReader();
                       reader.onload = (event) => {
                         setItems((prev) => ({
                           ...prev,
                           [category]: { file, preview: event.target?.result as string },
                         }));
                       };
                       reader.readAsDataURL(file);
                     }
                   }}
                />
              </div>
            ))}
          </div>

          <button
            onClick={handleVisualize}
            disabled={isGenerating}
            className="mt-auto w-full py-4 px-4 bg-black text-white rounded-xl font-semibold flex items-center justify-center gap-2 hover:bg-neutral-800 disabled:opacity-50 disabled:cursor-not-allowed transition-all active:scale-[0.98]"
          >
            {isGenerating ? (
              <>
                <Loader2 className="animate-spin" size={20} />
                Processing...
              </>
            ) : (
              <>
                Visualize
                <ArrowRight size={20} />
              </>
            )}
          </button>
        </div>

        {/* Right Side: The Visualization / Mannequin */}
        <div className="w-full md:w-2/3 bg-white p-8 flex flex-col items-center justify-center relative min-h-[500px] md:min-h-0">
          <div className="relative w-full h-full max-h-[600px] bg-neutral-50 rounded-2xl border border-neutral-100 overflow-hidden shadow-inner flex items-center justify-center p-6">
             {/* Stock Photo of Man or Generated Image */}
             <img 
               src={generatedImage || "/model.jpg"} 
               alt="Model"
               className="max-w-full max-h-full object-contain opacity-95"
             />
             
             {/* Gradient overlay at bottom for effect */}
             <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-black/20 to-transparent pointer-events-none" />

             {isGenerating && (
               <div className="absolute inset-0 bg-black/60 flex items-center justify-center backdrop-blur-sm z-30">
                 <div className="text-white text-center p-6 bg-black/40 rounded-2xl backdrop-blur-md border border-white/10">
                   <div className="w-12 h-12 mx-auto mb-4 flex items-center justify-center animate-spin-in-out">
                    <span className="italic text-blue-600 font-serif text-4xl pb-2">x</span>
                  </div>
                  <p className="font-medium text-lg">Mixing...</p>
                   <p className="text-sm text-neutral-400 mt-2">This might take a few seconds</p>
                 </div>
               </div>
             )}
          </div>

          {/* History Thumbnails */}
          {history.length > 0 && (
            <div className="w-full mt-6">
              <div className="flex items-center justify-between mb-3">
                <p className="text-sm font-medium text-neutral-500">History</p>
                <button 
                  onClick={clearHistory}
                  className="text-xs text-red-500 hover:text-red-600 font-medium flex items-center gap-1 px-2 py-1 rounded hover:bg-red-50 transition-colors"
                >
                  <Trash2 size={12} />
                  Clear
                </button>
              </div>
              <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-hide">
                {history.map((item, idx) => (
                  <button
                    key={item.id}
                    onClick={() => restoreHistory(item)}
                    className={cn(
                      "relative w-20 h-20 rounded-lg overflow-hidden border-2 flex-shrink-0 transition-all",
                      generatedImage === item.generatedImage 
                        ? "border-blue-500 ring-2 ring-blue-200" 
                        : "border-neutral-200 hover:border-neutral-300"
                    )}
                  >
                    <img 
                      src={item.generatedImage} 
                      alt={`History ${idx + 1}`} 
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

      </div>
    </main>
  )
}
