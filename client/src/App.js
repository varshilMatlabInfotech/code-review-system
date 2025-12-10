import React, { useState, useRef } from 'react';
import './App.css';

function App() {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    zipFile: null, // This will store the actual File object
    technology: ''
  });
  const [errors, setErrors] = useState({});

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({
      ...formData,
      [name]: value
    });

    // Clear error when user starts typing
    if (errors[name]) {
      setErrors({
        ...errors,
        [name]: ''
      });
    }
  };

  // Ref to maintain reference to the file input element
  const fileInputRef = useRef(null);

  const handleFileChange = (e) => {
    const file = e.target.files[0];

    // Validate file type and size
    if (file) {
      // Check if file size exceeds 2MB (2 * 1024 * 1024 bytes)
      const maxSize = 2 * 1024 * 1024; // 2MB in bytes
      if (file.size > maxSize) {
        setErrors({
          ...errors,
          zipFile: 'File size exceeds 2MB limit. Please select a file smaller than 2MB.'
        });
        setFormData({
          ...formData,
          zipFile: null
        });
        // Clear the file input
        if (fileInputRef.current) {
          fileInputRef.current.value = '';
        }
        return;
      }

      if (file.type !== 'application/zip' && !file.name.endsWith('.zip')) {
        setErrors({
          ...errors,
          zipFile: 'Please upload a ZIP file'
        });
        setFormData({
          ...formData,
          zipFile: null
        });
        // Clear the file input
        if (fileInputRef.current) {
          fileInputRef.current.value = '';
        }
      } else {
        setFormData({
          ...formData,
          zipFile: file
        });

        // Clear error if previously set
        if (errors.zipFile) {
          setErrors({
            ...errors,
            zipFile: ''
          });
        }
      }
    }
  };

  // Function to clear the file input
  const clearFileInput = () => {
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    setFormData({
      ...formData,
      zipFile: null
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Validation
    let newErrors = {};
    if (!formData.name.trim()) {
      newErrors.name = 'Name is required';
    }

    if (!formData.email.trim()) {
      newErrors.email = 'Email is required';
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      newErrors.email = 'Email is invalid';
    }

    // Re-validate file size during submission as an extra check
    if (formData.zipFile) {
      const maxSize = 2 * 1024 * 1024; // 2MB in bytes
      if (formData.zipFile.size > maxSize) {
        newErrors.zipFile = 'File size exceeds 2MB limit. Please select a file smaller than 2MB.';
      }
    } else {
      newErrors.zipFile = 'ZIP file is required';
    }

    if (!formData.technology) {
      newErrors.technology = 'Please select a technology';
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    // Prepare form data for API submission
    const formDataToSend = new FormData();
    formDataToSend.append('project', formData.zipFile);
    formDataToSend.append('name', formData.name);

    // Map technology selection to codeType as per API requirements
    let codeType = '';
    switch(formData.technology) {
      case 'nodejs':
        codeType = 'NODE';
        break;
      case 'reactjs':
        codeType = 'REACT';
        break;
      case 'fresher':
        codeType = 'FRESHER';
        break;
      case 'fullstack':
        codeType = 'FULLSTACK';
        break;
      default:
        codeType = 'UNKNOWN';
    }
    formDataToSend.append('codeType', codeType);

    // Log the form data that would be sent to the API for testing purposes
    console.log('Form data to be sent:', {
      project: formData.zipFile.name,
      name: formData.name,
      codeType: codeType
    });

    try {
      // Using environment variable for API endpoint, defaulting to localhost:3000 if not set
      const apiEndpoint = `${process.env.REACT_APP_API_ENDPOINT}/api/evaluate`

      const response = await fetch(apiEndpoint, {
        method: 'POST',
        body: formDataToSend,
      })

      if (response.ok) {
        await response.json();
        // Show success message to the user
        alert('Your data is submitted');

        // Reset form after successful submission
        setFormData({
          name: '',
          email: '',
          zipFile: null,
          technology: ''
        });
        setErrors({});
        // Also clear the file input element
        if (fileInputRef.current) {
          fileInputRef.current.value = '';
        }
      } else {
        const errorData = await response.json();
        console.error('Submission error:', errorData);
        alert('Submission failed: ' + (errorData.message || 'Unknown error'));
      }
    } catch (error) {
      console.error('Network error:', error);
      alert('Network error: Could not submit the form');
    }
  };

  return (
    <div className="container">
      <h1>Application Form</h1>
      <form onSubmit={handleSubmit} className="form">
        {/* Name Input */}
        <div className="input-group">
          <label htmlFor="name">Name</label>
          <input
            type="text"
            id="name"
            name="name"
            value={formData.name}
            onChange={handleChange}
            className={errors.name ? 'error' : ''}
          />
          {errors.name && <span className="error-message">{errors.name}</span>}
        </div>

        {/* Email Input */}
        <div className="input-group">
          <label htmlFor="email">Email</label>
          <input
            type="email"
            id="email"
            name="email"
            value={formData.email}
            onChange={handleChange}
            className={errors.email ? 'error' : ''}
          />
          {errors.email && <span className="error-message">{errors.email}</span>}
        </div>

        {/* ZIP File Upload */}
        <div className="input-group">
          <label htmlFor="zipFile">Upload ZIP File</label>
          <input
            type="file"
            id="zipFile"
            name="zipFile"
            accept=".zip,application/zip"
            onChange={handleFileChange}
            ref={fileInputRef}
            className={errors.zipFile ? 'error' : ''}
          />
          <div className="file-hint">Maximum file size: 2MB</div>
          {errors.zipFile && <span className="error-message">{errors.zipFile}</span>}
          {formData.zipFile && (
            <div className="file-info">
              <span className="file-name">Selected: {formData.zipFile.name}</span>
              <span className="file-size"> ({(formData.zipFile.size > 1024 * 1024)
                ? `${(formData.zipFile.size / (1024 * 1024)).toFixed(2)} MB`
                : `${(formData.zipFile.size / 1024).toFixed(2)} KB`})</span>
              <button
                type="button"
                className="remove-file-btn"
                onClick={clearFileInput}
              >
                Remove
              </button>
            </div>
          )}
        </div>

        {/* Technology Selection */}
        <div className="input-group">
          <label htmlFor="technology">Select Technology</label>
          <select
            id="technology"
            name="technology"
            value={formData.technology}
            onChange={handleChange}
            className={errors.technology ? 'error' : ''}
          >
            <option value="">-- Select --</option>
            <option value="nodejs">Node.js</option>
            <option value="reactjs">React.js</option>
            <option value="fresher">Fresher</option>
            <option value="fullstack">FullStack</option>
          </select>
          {errors.technology && <span className="error-message">{errors.technology}</span>}
        </div>

        {errors.submit && <div className="error-message submit-error">{errors.submit}</div>}
        <button type="submit" className="submit-btn">Submit</button>
      </form>
    </div>
  );
}

export default App;
