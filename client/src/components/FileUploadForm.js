import React, { useState } from 'react';

const FileUploadForm = () => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    description: ''
  });
  
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [submitted, setSubmitted] = useState(false);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      // Check if file size exceeds 2MB (2 * 1024 * 1024 bytes)
      const maxSize = 2 * 1024 * 1024; // 2MB in bytes
      if (file.size > maxSize) {
        alert(`File size exceeds 2MB limit. Please select a file smaller than 2MB.`);
        // Reset the file input
        e.target.value = '';
        return;
      }

      setSelectedFile(file);

      // Create a preview URL for image files
      if (file.type.startsWith('image/')) {
        const url = URL.createObjectURL(file);
        setPreviewUrl(url);
      } else {
        setPreviewUrl(null);
      }
    }
  };

  const handleFormSubmit = (e) => {
    e.preventDefault();
    
    const submissionData = {
      ...formData,
      file: selectedFile ? selectedFile.name : null
    };
    
    console.log('Form submitted with data:', submissionData);
    
    // Simulate form submission
    setSubmitted(true);
    
    // In a real app, you would send the data to an API here
    // Reset the form after submission if needed
    // setTimeout(() => setSubmitted(false), 3000);
  };

  const removeFile = () => {
    setSelectedFile(null);
    setPreviewUrl(null);
    
    // Reset the file input element
    const fileInput = document.querySelector('input[type="file"]');
    if (fileInput) {
      fileInput.value = '';
    }
  };

  return (
    <div style={{ padding: '20px', maxWidth: '600px', margin: '0 auto' }}>
      <h2>File Upload Form</h2>
      
      {submitted && (
        <div style={{ 
          backgroundColor: '#d4edda', 
          color: '#155724', 
          padding: '10px', 
          borderRadius: '4px',
          marginBottom: '15px'
        }}>
          Form submitted successfully!
        </div>
      )}
      
      <form onSubmit={handleFormSubmit}>
        <div style={{ marginBottom: '15px' }}>
          <label htmlFor="name">Name:</label>
          <input
            type="text"
            id="name"
            name="name"
            value={formData.name}
            onChange={handleInputChange}
            style={{ width: '100%', padding: '8px', marginTop: '5px' }}
          />
        </div>
        
        <div style={{ marginBottom: '15px' }}>
          <label htmlFor="email">Email:</label>
          <input
            type="email"
            id="email"
            name="email"
            value={formData.email}
            onChange={handleInputChange}
            style={{ width: '100%', padding: '8px', marginTop: '5px' }}
          />
        </div>
        
        <div style={{ marginBottom: '15px' }}>
          <label htmlFor="description">Description:</label>
          <textarea
            id="description"
            name="description"
            value={formData.description}
            onChange={handleInputChange}
            rows="4"
            style={{ width: '100%', padding: '8px', marginTop: '5px' }}
          />
        </div>
        
        <div style={{ marginBottom: '15px' }}>
          <label htmlFor="file">Upload File (Max 2MB):</label>
          <input
            type="file"
            id="file"
            name="file"
            onChange={handleFileChange}
            style={{ width: '100%', padding: '8px', marginTop: '5px' }}
          />
          <div style={{ fontSize: '12px', color: '#6c757d', marginTop: '5px' }}>
            Maximum file size: 2MB
          </div>

          {selectedFile && (
            <div style={{
              marginTop: '10px',
              padding: '10px',
              backgroundColor: '#f8f9fa',
              borderRadius: '4px'
            }}>
              <p><strong>Selected file:</strong> {selectedFile.name} ({(selectedFile.size / 1024).toFixed(2)} KB)</p>

              {previewUrl && (
                <div style={{ marginTop: '10px' }}>
                  <strong>Preview:</strong>
                  <img
                    src={previewUrl}
                    alt="Preview"
                    style={{
                      maxWidth: '200px',
                      maxHeight: '200px',
                      marginTop: '10px',
                      border: '1px solid #ddd',
                      borderRadius: '4px'
                    }}
                  />
                </div>
              )}

              <button
                type="button"
                onClick={removeFile}
                style={{
                  marginTop: '10px',
                  padding: '5px 10px',
                  backgroundColor: '#dc3545',
                  color: 'white',
                  border: 'none',
                  borderRadius: '4px',
                  cursor: 'pointer'
                }}
              >
                Remove File
              </button>
            </div>
          )}
        </div>
        
        <button 
          type="submit"
          style={{
            padding: '10px 20px',
            backgroundColor: '#007bff',
            color: 'white',
            border: 'none',
            borderRadius: '4px',
            cursor: 'pointer'
          }}
        >
          Submit Form
        </button>
      </form>
    </div>
  );
};

export default FileUploadForm;