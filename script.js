const uploadArea = document.getElementById('uploadArea');
const fileInput = document.getElementById('fileInput');
const resultArea = document.getElementById('resultArea');
const loading = document.getElementById('loading');
const originalImage = document.getElementById('originalImage');
const compressedImage = document.getElementById('compressedImage');
const originalInfo = document.getElementById('originalInfo');
const compressedInfo = document.getElementById('compressedInfo');
const downloadBtn = document.getElementById('downloadBtn');
const resetBtn = document.getElementById('resetBtn');

let compressedBlob = null;
let originalFileName = '';

// 点击上传区域
uploadArea.addEventListener('click', () => {
    fileInput.click();
});

// 文件选择
fileInput.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (file) {
        handleFile(file);
    }
});

// 拖拽上传
uploadArea.addEventListener('dragover', (e) => {
    e.preventDefault();
    uploadArea.classList.add('dragover');
});

uploadArea.addEventListener('dragleave', () => {
    uploadArea.classList.remove('dragover');
});

uploadArea.addEventListener('drop', (e) => {
    e.preventDefault();
    uploadArea.classList.remove('dragover');
    const file = e.dataTransfer.files[0];
    if (file && file.type.startsWith('image/')) {
        handleFile(file);
    }
});

// 处理文件
async function handleFile(file) {
    originalFileName = file.name;
    
    // 显示加载状态
    uploadArea.style.display = 'none';
    resultArea.style.display = 'none';
    loading.style.display = 'block';
    
    try {
        // 显示原图
        const originalUrl = URL.createObjectURL(file);
        originalImage.src = originalUrl;
        originalInfo.textContent = `尺寸: ${await getImageDimensions(file)} | 大小: ${formatFileSize(file.size)}`;
        
        // 压缩图片
        compressedBlob = await compressImage(file);
        
        // 显示压缩后的图片
        const compressedUrl = URL.createObjectURL(compressedBlob);
        compressedImage.src = compressedUrl;
        compressedInfo.textContent = `尺寸: ${await getImageDimensionsFromBlob(compressedBlob)} | 大小: ${formatFileSize(compressedBlob.size)}`;
        
        // 显示结果
        loading.style.display = 'none';
        resultArea.style.display = 'block';
        
    } catch (error) {
        alert('图片处理失败，请重试');
        console.error(error);
        reset();
    }
}

// 压缩图片
async function compressImage(file) {
    const targetSize = 1 * 1024 * 1024; // 1MB
    
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = (e) => {
            const img = new Image();
            img.onload = () => {
                const canvas = document.createElement('canvas');
                canvas.width = img.width;
                canvas.height = img.height;
                
                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, 0, 0);
                
                // 如果原图已经小于1M，直接返回
                if (file.size <= targetSize) {
                    canvas.toBlob(resolve, 'image/jpeg', 0.95);
                    return;
                }
                
                // 二分法查找最佳质量
                let quality = 0.9;
                let minQuality = 0.1;
                let maxQuality = 0.95;
                let attempts = 0;
                const maxAttempts = 10;
                
                function tryCompress() {
                    canvas.toBlob((blob) => {
                        attempts++;
                        
                        if (blob.size <= targetSize || attempts >= maxAttempts) {
                            resolve(blob);
                        } else if (blob.size > targetSize) {
                            maxQuality = quality;
                            quality = (minQuality + quality) / 2;
                            tryCompress();
                        } else {
                            minQuality = quality;
                            quality = (quality + maxQuality) / 2;
                            tryCompress();
                        }
                    }, 'image/jpeg', quality);
                }
                
                tryCompress();
            };
            img.onerror = reject;
            img.src = e.target.result;
        };
        reader.onerror = reject;
        reader.readAsDataURL(file);
    });
}

// 获取图片尺寸
function getImageDimensions(file) {
    return new Promise((resolve) => {
        const img = new Image();
        img.onload = () => {
            resolve(`${img.width} × ${img.height}`);
        };
        img.src = URL.createObjectURL(file);
    });
}

// 从Blob获取图片尺寸
function getImageDimensionsFromBlob(blob) {
    return new Promise((resolve) => {
        const img = new Image();
        img.onload = () => {
            resolve(`${img.width} × ${img.height}`);
        };
        img.src = URL.createObjectURL(blob);
    });
}

// 格式化文件大小
function formatFileSize(bytes) {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(2) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
}

// 下载图片
downloadBtn.addEventListener('click', () => {
    if (!compressedBlob) return;
    
    const url = URL.createObjectURL(compressedBlob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `compressed_${originalFileName.replace(/\.[^/.]+$/, '')}.jpg`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
});

// 重置
resetBtn.addEventListener('click', reset);

function reset() {
    uploadArea.style.display = 'block';
    resultArea.style.display = 'none';
    loading.style.display = 'none';
    fileInput.value = '';
    compressedBlob = null;
    originalFileName = '';
}
