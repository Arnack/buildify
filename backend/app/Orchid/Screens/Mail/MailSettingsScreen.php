<?php

namespace App\Orchid\Screens\Mail;

use App\Models\MailSetting;
use Orchid\Screen\Fields\Input;
use Orchid\Screen\Fields\Password;
use Orchid\Screen\Fields\Select;
use Orchid\Screen\Actions\Button;
use Orchid\Screen\Screen;
use Orchid\Support\Facades\Layout;
use Orchid\Support\Facades\Toast;
use Illuminate\Http\Request;

class MailSettingsScreen extends Screen
{
    /**
     * Fetch data to be displayed on the screen.
     */
    public function query(): iterable
    {
        $settings = MailSetting::all()->pluck('value', 'key')->toArray();
        
        return [
            'settings' => [
                'from_address' => $settings['from_address'] ?? '',
                'from_name' => $settings['from_name'] ?? '',
                'smtp_host' => $settings['smtp_host'] ?? '',
                'smtp_port' => $settings['smtp_port'] ?? '587',
                'smtp_username' => $settings['smtp_username'] ?? '',
                'smtp_password' => $settings['smtp_password'] ?? '',
                'smtp_encryption' => $settings['smtp_encryption'] ?? 'tls',
            ]
        ];
    }

    /**
     * The name of the screen displayed in the header.
     */
    public function name(): ?string
    {
        return 'Настройки Email';
    }

    /**
     * The screen's description.
     */
    public function description(): ?string
    {
        return 'Управление настройками отправки email-сообщений и инвойсов';
    }

    /**
     * The screen's action buttons.
     */
    public function commandBar(): iterable
    {
        return [
            Button::make('Сохранить')
                ->icon('bs.check-circle')
                ->method('save')
        ];
    }

    /**
     * The screen's layout elements.
     */
    public function layout(): iterable
    {
        return [
            Layout::rows([
                Input::make('settings.from_address')
                    ->title('Email отправителя')
                    ->placeholder('noreply@buildlify.com')
                    ->help('Email адрес, который будет отображаться как отправитель')
                    ->required(),

                Input::make('settings.from_name')
                    ->title('Имя отправителя')
                    ->placeholder('Buildlify')
                    ->help('Имя, которое будет отображаться как отправитель')
                    ->required(),

                Input::make('settings.smtp_host')
                    ->title('SMTP хост')
                    ->placeholder('smtp.gmail.com')
                    ->help('Адрес SMTP сервера для отправки писем')
                    ->required(),

                Input::make('settings.smtp_port')
                    ->type('number')
                    ->title('SMTP порт')
                    ->placeholder('587')
                    ->help('Порт SMTP сервера (обычно 587 для TLS или 465 для SSL)')
                    ->required(),

                Select::make('settings.smtp_encryption')
                    ->title('Шифрование')
                    ->options([
                        'tls' => 'TLS (рекомендуется)',
                        'ssl' => 'SSL',
                        '' => 'Без шифрования',
                    ])
                    ->help('Тип шифрования соединения')
                    ->required(),

                Input::make('settings.smtp_username')
                    ->title('SMTP логин')
                    ->placeholder('username@gmail.com')
                    ->help('Имя пользователя для авторизации на SMTP сервере')
                    ->required(),

                Password::make('settings.smtp_password')
                    ->title('SMTP пароль')
                    ->placeholder('••••••••••••••••')
                    ->help('Пароль для авторизации (для Gmail используйте App Password)')
                    ->required(),
            ])->title('Настройки SMTP')
        ];
    }

    /**
     * @param Request $request
     *
     * @return \Illuminate\Http\RedirectResponse
     */
    public function save(Request $request)
    {
        $request->validate([
            'settings.from_address' => 'required|email|max:255',
            'settings.from_name' => 'required|string|max:255',
            'settings.smtp_host' => 'required|string|max:255',
            'settings.smtp_port' => 'required|integer|min:1|max:65535',
            'settings.smtp_username' => 'required|string|max:255',
            'settings.smtp_password' => 'required|string',
            'settings.smtp_encryption' => 'required|string|in:tls,ssl,',
        ]);

        $settings = $request->get('settings');

        // Сохраняем настройки
        MailSetting::set('from_address', $settings['from_address'], 'Email адрес отправителя');
        MailSetting::set('from_name', $settings['from_name'], 'Имя отправителя');
        MailSetting::set('smtp_host', $settings['smtp_host'], 'SMTP хост');
        MailSetting::set('smtp_port', $settings['smtp_port'], 'SMTP порт');
        MailSetting::set('smtp_username', $settings['smtp_username'], 'SMTP логин');
        MailSetting::set('smtp_password', $settings['smtp_password'], 'SMTP пароль');
        MailSetting::set('smtp_encryption', $settings['smtp_encryption'], 'Тип шифрования');

        // Очищаем кеш настроек
        MailSetting::clearCache();

        Toast::info('Настройки Email успешно сохранены');

        return redirect()->route('platform.mail.settings');
    }
}



