const { mediaAssetRepository } = require('../repositories');
const { cloudinary, isConfigured } = require('../config/cloudinary');

class MediaService {
  async list(folder) {
    const filter = folder ? { folder } : {};
    return mediaAssetRepository.find(filter, { sort: '-createdAt' });
  }

  async folders() {
    const all = await mediaAssetRepository.find({});
    return [...new Set(all.map((a) => a.folder || 'general'))];
  }

  async save({
    file,
    url,
    publicId,
    folder,
    originalName,
    size,
    mimeType,
    userId,
    localUrl,
  }) {

    // -------- JSON Request --------
    if (!file && url) {
      return mediaAssetRepository.create({
        url,
        publicId,
        folder: folder || 'general',
        originalName,
        size,
        mimeType,
        uploadedBy: userId,
      });
    }

    // -------- File Upload --------
    const isCloud = isConfigured && file.path;

    return mediaAssetRepository.create({
      url: isCloud ? file.path : (localUrl || `/uploads/${file.filename}`),
      publicId: isCloud ? file.filename : undefined,
      folder: folder || 'general',
      originalName: file.originalname,
      size: file.size,
      mimeType: file.mimetype,
      uploadedBy: userId,
    });
  }

  async remove(id) {
    const asset = await mediaAssetRepository.findById(id);

    if (!asset) return null;

    if (isConfigured && asset.publicId) {
      const resourceType = asset.mimeType?.startsWith('video/') ? 'video' : 'image';
      await cloudinary.uploader.destroy(asset.publicId, { resource_type: resourceType });
    }

    return mediaAssetRepository.deleteById(id);
  }
}

module.exports = new MediaService();