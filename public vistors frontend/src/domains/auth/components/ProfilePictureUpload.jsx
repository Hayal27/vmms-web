
import React, { useState, useCallback, useEffect } from "react";
import Axios from "axios";
import Cropper from "react-easy-crop";
import { useAuth } from "../services/AuthContext";
import getCroppedImg from "./cropImageHelper";

const ProfilePictureUpload = ({ token, onUploadSuccess, onCancel, sidebarState: propSidebarState }) => {
  const { state } = useAuth();
  // Use token prop or fallback to token from localStorage
  const authToken = token || localStorage.getItem("token");

  const [selectedFile, setSelectedFile] = useState(null);
  const [imageSrc, setImageSrc] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  // Sidebar state management
  const [sidebarState, setSidebarState] = useState({
    isCollapsed: false,
    sidebarWidth: 60,
    mainContentMargin: 280
  });

  // Cropping states
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState(null);

  // Listen for sidebar state changes
  useEffect(() => {
    if (propSidebarState) {
      setSidebarState(propSidebarState);
    }
  }, [propSidebarState]);

  useEffect(() => {
    const handleSidebarChange = (event) => {
      setSidebarState({
        isCollapsed: event.detail.isCollapsed,
        sidebarWidth: event.detail.sidebarWidth,
        mainContentMargin: event.detail.mainContentMargin
      });
    };

    window.addEventListener('sidebarStateChange', handleSidebarChange);
    return () => {
      window.removeEventListener('sidebarStateChange', handleSidebarChange);
    };
  }, []);

  const handleFileChange = async (e) => {
    setError("");
    setSuccessMessage("");
    if (e.target.files && e.target.files.length > 0) {
      const file = e.target.files[0];
      
      // Validate file size (max 5MB)
      if (file.size > 5 * 1024 * 1024) {
        setError("File size must be less than 5MB");
        return;
      }

      // Validate file type
      if (!file.type.startsWith('image/')) {
        setError("Please select a valid image file");
        return;
      }

      setSelectedFile(file);
      // Load image into src for cropping
      const reader = new FileReader();
      reader.addEventListener("load", () => {
        setImageSrc(reader.result);
      });
      reader.readAsDataURL(file);
    }
  };

  const onCropComplete = useCallback((croppedArea, croppedAreaPx) => {
    setCroppedAreaPixels(croppedAreaPx);
  }, []);

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!selectedFile || !imageSrc) {
      setError("Please select a file to upload.");
      return;
    }
    setUploading(true);
    setError("");
    setSuccessMessage("");
    
    try {
      // Get the cropped image blob.
      const croppedImageBlob = await getCroppedImg(imageSrc, croppedAreaPixels);

      // Convert blob to file so we can insert into FormData.
      const croppedFile = new File([croppedImageBlob], selectedFile.name, { type: selectedFile.type });
      const formData = new FormData();
      formData.append("avatar", croppedFile);
      formData.append("user_id", state.user);

      const response = await Axios.post(
        `${(typeof import.meta !== 'undefined' && (import.meta.env?.VITE_API_BASE_URL || import.meta.env?.VITE_API_URL)) || 'http://localhost:5000/api'}/uploadProfilePicture`,
        formData,
        {
          headers: {
            "Content-Type": "multipart/form-data",
            Authorization: `Bearer ${authToken}`,
          },
        }
      );
      
      if (response.data && response.data.success) {
        setSuccessMessage("Profile picture updated successfully!");
        setTimeout(() => {
          setSuccessMessage("");
          if (onUploadSuccess) {
            onUploadSuccess(response.data.avatarUrl);
          }
        }, 2000);
      } else {
        setError("Upload failed. Please try again.");
      }
    } catch (uploadError) {
      console.error("Error uploading profile picture:", uploadError);
      if (uploadError.response?.status === 413) {
        setError("File is too large. Please select a smaller image.");
      } else if (uploadError.response?.status === 401) {
        setError("Authentication failed. Please log in again.");
      } else {
        setError("Error uploading profile picture. Please try again.");
      }
    }
    setUploading(false);
  };

  const resetForm = () => {
    setSelectedFile(null);
    setImageSrc(null);
    setCrop({ x: 0, y: 0 });
    setZoom(1);
    setCroppedAreaPixels(null);
    setError("");
    setSuccessMessage("");
  };

  const handleCancel = () => {
    resetForm();
    if (onCancel) {
      onCancel();
    }
  };

  // Dynamic styles based on sidebar state
  const dynamicStyles = propSidebarState ? {} : {
    marginLeft: sidebarState.isCollapsed ? '0' : `${sidebarState.sidebarWidth || 280}px`,
    transition: 'margin-left 0.3s ease-in-out'
  };

  // Mobile responsive - no margin on mobile
  if (typeof window !== 'undefined' && window.innerWidth <= 768) {
    dynamicStyles.marginLeft = '0';
  }

  return (
    <div 
      className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 transition-all duration-300 ease-in-out"
      style={dynamicStyles}
      data-sidebar-collapsed={sidebarState.isCollapsed}
    >
      <div className="px-4 py-6 max-w-4xl mx-auto">
        {/* Header Section */}
        <div className="bg-white rounded-2xl shadow-lg border border-slate-200 mb-8 overflow-hidden">
          <div className="px-8 py-6 border-b border-slate-200 bg-gradient-to-r from-blue-50 via-indigo-50 to-purple-50">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-xl shadow-lg">
                <i className="bi bi-person-circle text-white text-2xl"></i>
              </div>
              <div>
                <h1 className="text-2xl font-bold text-slate-900 mb-1">
                  Update Profile Picture
                </h1>
                <p className="text-slate-600">
                  Upload and crop your profile picture with professional quality
                </p>
              </div>
              {sidebarState.isCollapsed && (
                <span className="ml-auto inline-flex items-center px-3 py-1.5 rounded-full text-sm font-medium bg-amber-100 text-amber-800 border border-amber-200">
                  <i className="bi bi-layout-sidebar-inset mr-2"></i>
                  Compact View
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Main Content */}
        <div className="bg-white rounded-2xl shadow-lg border border-slate-200 overflow-hidden">
          <div className="p-8">
            {/* Alert Messages */}
            {error && (
              <div className="bg-red-50 border-l-4 border-red-400 p-6 rounded-xl shadow-sm mb-6">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <i className="bi bi-exclamation-triangle-fill text-red-400 text-xl"></i>
                  </div>
                  <div className="ml-3">
                    <p className="text-red-800 font-medium">{error}</p>
                  </div>
                  <div className="ml-auto pl-3">
                    <button
                      className="inline-flex p-2 text-red-400 hover:text-red-600 hover:bg-red-100 rounded-lg transition-colors duration-200"
                      onClick={() => setError("")}
                    >
                      <i className="bi bi-x-lg"></i>
                    </button>
                  </div>
                </div>
              </div>
            )}

            {successMessage && (
              <div className="bg-emerald-50 border-l-4 border-emerald-400 p-6 rounded-xl shadow-sm mb-6">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <div className="p-2 bg-emerald-100 rounded-lg">
                      <i className="bi bi-check-circle-fill text-emerald-600 text-xl"></i>
                    </div>
                  </div>
                  <div className="ml-3">
                    <h3 className="text-emerald-800 font-semibold">Success!</h3>
                    <p className="text-emerald-700 mt-1">{successMessage}</p>
                  </div>
                </div>
              </div>
            )}

            <form onSubmit={handleUpload} className="space-y-8">
              {/* File Upload Section */}
              <div className="space-y-4">
                <div className="flex items-center gap-3 mb-4">
                  <div className="p-2 bg-blue-100 rounded-lg">
                    <i className="bi bi-cloud-upload text-blue-600 text-lg"></i>
                  </div>
                  <h3 className="text-lg font-semibold text-slate-900">Select Image</h3>
                </div>

                <div className="relative">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleFileChange}
                    className="hidden"
                    id="file-upload"
                    disabled={uploading}
                  />
                  <label
                    htmlFor="file-upload"
                    className={`flex flex-col items-center justify-center w-full h-64 border-2 border-dashed rounded-xl cursor-pointer transition-all duration-200 ${
                      uploading
                        ? 'border-slate-300 bg-slate-50 cursor-not-allowed'
                        : 'border-blue-300 bg-blue-50 hover:bg-blue-100 hover:border-blue-400'
                    }`}
                  >
                    <div className="flex flex-col items-center justify-center pt-5 pb-6">
                      <div className={`p-4 rounded-full mb-4 ${
                        uploading ? 'bg-slate-200' : 'bg-blue-200'
                      }`}>
                        <i className={`bi bi-cloud-upload text-3xl ${
                          uploading ? 'text-slate-500' : 'text-blue-600'
                        }`}></i>
                      </div>
                      <p className={`mb-2 text-lg font-semibold ${
                        uploading ? 'text-slate-500' : 'text-slate-700'
                      }`}>
                        {selectedFile ? selectedFile.name : 'Click to upload image'}
                      </p>
                      <p className={`text-sm ${
                        uploading ? 'text-slate-400' : 'text-slate-500'
                      }`}>
                        PNG, JPG, JPEG up to 5MB
                      </p>
                    </div>
                  </label>
                </div>

                {selectedFile && (
                  <div className="bg-slate-50 rounded-xl p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-emerald-100 rounded-lg">
                          <i className="bi bi-file-earmark-image text-emerald-600"></i>
                        </div>
                        <div>
                          <p className="font-medium text-slate-900">{selectedFile.name}</p>
                          <p className="text-sm text-slate-500">
                            {(selectedFile.size / 1024 / 1024).toFixed(2)} MB
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={resetForm}
                        className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors duration-200"
                        disabled={uploading}
                      >
                        <i className="bi bi-trash"></i>
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Image Cropping Section */}
              {imageSrc && (
                <div className="space-y-6">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="p-2 bg-purple-100 rounded-lg">
                      <i className="bi bi-crop text-purple-600 text-lg"></i>
                    </div>
                    <h3 className="text-lg font-semibold text-slate-900">Crop & Adjust</h3>
                  </div>

                  {/* Crop Container */}
                  <div className="relative w-full h-96 bg-slate-100 rounded-xl overflow-hidden border-2 border-slate-200">
                    <Cropper
                      image={imageSrc}
                      crop={crop}
                      zoom={zoom}
                      aspect={1}
                      onCropChange={setCrop}
                      onZoomChange={setZoom}
                      onCropComplete={onCropComplete}
                      style={{
                        containerStyle: {
                          width: '100%',
                          height: '100%',
                          backgroundColor: '#f8fafc'
                        }
                      }}
                    />
                  </div>

                  {/* Zoom Controls */}
                  <div className="bg-slate-50 rounded-xl p-6">
                    <div className="flex items-center gap-4">
                      <label className="text-sm font-medium text-slate-700 min-w-0 flex-shrink-0">
                        Zoom Level:
                      </label>
                      <div className="flex-1 flex items-center gap-3">
                        <i className="bi bi-zoom-out text-slate-400"></i>
                        <input
                          id="zoomRange"
                          type="range"
                          min={1}
                          max={3}
                          step={0.1}
                          value={zoom}
                          onChange={(e) => setZoom(parseFloat(e.target.value))}
                          className="flex-1 h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer slider"
                          disabled={uploading}
                        />
                        <i className="bi bi-zoom-in text-slate-400"></i>
                      </div>
                      <span className="text-sm font-mono text-slate-600 min-w-0 flex-shrink-0">
                        {zoom.toFixed(1)}x
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex items-center justify-end gap-4 pt-6 border-t border-slate-200">
                <button
                  type="button"
                  onClick={handleCancel}
                  className="px-6 py-3 text-slate-700 bg-white border border-slate-300 rounded-xl hover:bg-slate-50 hover:border-slate-400 transition-all duration-200 font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                  disabled={uploading}
                >
                  <i className="bi bi-x-circle mr-2"></i>
                  Cancel
                </button>
                
                <button
                  type="submit"
                  disabled={uploading || !selectedFile || !imageSrc}
                  className="px-6 py-3 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white font-semibold rounded-xl transition-all duration-200 shadow-lg hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed transform hover:scale-105 disabled:transform-none"
                >
                  {uploading ? (
                    <>
                      <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent mr-2 inline-block"></div>
                      Uploading...
                    </>
                  ) : (
                    <>
                      <i className="bi bi-cloud-upload mr-2"></i>
                      Upload Picture
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* Help Section */}
        <div className="bg-blue-50 border border-blue-200 rounded-xl p-6 mt-6">
          <div className="flex items-start gap-3">
            <div className="p-2 bg-blue-100 rounded-lg">
              <i className="bi bi-info-circle text-blue-600"></i>
            </div>
            <div>
              <h4 className="font-semibold text-blue-900 mb-2">Tips for best results:</h4>
              <ul className="text-blue-800 text-sm space-y-1">
                <li>• Use high-quality images for better results</li>
                <li>• Square images work best for profile pictures</li>
                <li>• Keep file size under 5MB for faster uploads</li>
                <li>• Use the zoom slider to adjust the crop area</li>
                <li>• Drag the image to reposition it within the crop area</li>
              </ul>
            </div>
          </div>
        </div>
      </div>

      {/* Custom Styles for Range Slider */}
      <style jsx>{`
        .slider::-webkit-slider-thumb {
          appearance: none;
          height: 20px;
          width: 20px;
          border-radius: 50%;
          background: #3b82f6;
          cursor: pointer;
          box-shadow: 0 2px 4px rgba(0, 0, 0, 0.2);
          transition: all 0.2s ease;
        }
        
        .slider::-webkit-slider-thumb:hover {
          background: #2563eb;
          transform: scale(1.1);
        }
        
        .slider::-moz-range-thumb {
          height: 20px;
          width: 20px;
          border-radius: 50%;
          background: #3b82f6;
          cursor: pointer;
          border: none;
          box-shadow: 0 2px 4px rgba(0, 0, 0, 0.2);
        }
      `}</style>
    </div>
  );
};

export default ProfilePictureUpload;
