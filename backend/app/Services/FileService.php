<?php

namespace App\Services;

use App\Models\File;
use Exception;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Orchid\Attachment\Models\Attachment;

class FileService
{

    /**
     * @param string $path
     * @param int $userId
     * @param string|null $name
     * @param int|null $size
     * @return File
     */
    public function createModel(string $path, int $userId, ?string $name = null, ?int $size = null): File
    {
        return File::create([
            'user_id' => $userId,
            'path' => $path,
            'name' => $name,
            'size' => $size,
        ]);
    }

    public function createFromUploadFile(UploadedFile $file, int $userId): File
    {
        $path = $file->store('attachments', 'public');
        return $this->createModel(
            $path, 
            $userId, 
            $file->getClientOriginalName(),
            $file->getSize()
        );
    }

    /**
     * @param int $attachmentId
     * @param int $userId
     * @return File
     * @throws Exception
     */
    public function createFromAttachment(int $attachmentId, int $userId): File
    {
        $attachment = Attachment::find($attachmentId);
        
        if (!$attachment) {
            throw new Exception("Attachment not found with ID: {$attachmentId}");
        }

        // Orchid использует метод physicalPath() для получения физического пути
        $newFileName = $attachment->name . '.' . $attachment->extension;
        $destinationPath = 'attachments/' . $newFileName;
        
        try {
            // Получаем физический путь к файлу Orchid
            $physicalPath = $attachment->physicalPath();
            
            if (file_exists($physicalPath)) {
                // Файл существует, копируем его
                $contents = file_get_contents($physicalPath);
                Storage::disk('public')->put($destinationPath, $contents);
            } else {
                throw new Exception("Physical file not found at: {$physicalPath}");
            }
        } catch (\Exception $e) {
            // Если не удалось получить физический путь, используем URL Orchid напрямую
            // Просто сохраняем путь из attachment (Orchid сам управляет файлами)
            $destinationPath = ltrim($attachment->path . $attachment->name . '.' . $attachment->extension, '/');
        }
        
        // Создаем запись в таблице files
        $file = File::create([
            'user_id' => $userId,
            'path' => $destinationPath,
            'name' => $attachment->original_name,
            'size' => $attachment->size,
        ]);

        return $file;
    }
}
