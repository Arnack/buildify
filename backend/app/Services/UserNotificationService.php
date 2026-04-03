<?php
namespace App\Services;


use App\Models\UserNotification;
use App\Models\User;
use App\Models\UserSettings;
use Illuminate\Support\Facades\App;
use Illuminate\Support\Facades\Log;

class UserNotificationService
{
    /**
     * Get user's preferred language
     */
    private function getUserLanguage(User $user): string
    {
        $settings = UserSettings::where('user_id', $user->id)->first();
        $locale = $settings->localization ?? 'en-US';
        
        // Extract language code (e.g., 'en' from 'en-US')
        $lang = explode('-', $locale);
        return $lang[0];
    }

    /**
     * Create localized notification for user
     * 
     * @param User $user
     * @param string $type
     * @param string $titleKey
     * @param string $messageKey
     * @param array $params
     * @param array $additionalData
     * @return UserNotification|null
     */
    public function createLocalizedNotification(
        User $user,
        string $type,
        string $titleKey,
        string $messageKey,
        array $params = [],
        array $additionalData = []
    ): ?UserNotification {
        try {
            // Get user's language and set locale temporarily
            $userLang = $this->getUserLanguage($user);
            $currentLocale = App::getLocale();
            App::setLocale($userLang);

            $title = __($titleKey, $params);
            $message = __($messageKey, $params);

            // Restore original locale
            App::setLocale($currentLocale);

            $notificationData = array_merge([
                'type' => $type,
                'title' => $title,
                'message' => $message,
                'created_at' => now()->format('Y-m-d H:i:s'),
            ], $additionalData);

            return UserNotification::create([
                'user_id' => $user->id,
                'data' => json_encode($notificationData),
                'read_at' => null,
            ]);
        } catch (\Exception $e) {
            Log::error('Failed to create localized notification', [
                'user_id' => $user->id,
                'type' => $type,
                'error' => $e->getMessage()
            ]);
            return null;
        }
    }

    /**
     * @param int $userId
     * @return mixed
     */
    public function getCountUnreadNotifications(int $userId): int
    {
        return UserNotification::where('user_id', $userId)->whereNull('read_at')->count();
    }

    /**
     * @param int $userId
     * @return mixed
     */
    public function getNotifications(int $userId): mixed
    {
        return UserNotification::where('user_id', $userId)->select('id', 'data', 'created_at', 'read_at')->get();
    }

    /**
     * @param int $userId
     * @param array|null $ids
     * @return mixed
     */
    public function readNotifications(int $userId, ?array $ids): mixed
    {
        if ($ids !== null) {
            return UserNotification::where('user_id', $userId)->whereIn('id', $ids)->update(['read_at' => date('Y-m-d H:i:s')]);
        } else {
            return UserNotification::where('user_id', $userId)->whereNull('read_at')->update(['read_at' => date('Y-m-d H:i:s')]);
        }
    }
}
