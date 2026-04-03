<?php

namespace App\Orchid\Screens\WelcomeScreen;

use App\Models\WelcomeScreenSetting;
use Orchid\Screen\Actions\Link;
use Orchid\Screen\Fields\Label;
use Orchid\Screen\Screen;
use Orchid\Support\Facades\Layout;

class ViewScreen extends Screen
{
    /**
     * @var WelcomeScreenSetting
     */
    public $setting;

    /**
     * Fetch data to be displayed on the screen.
     *
     * @return array
     */
    public function query(WelcomeScreenSetting $setting): iterable
    {
        $this->setting = $setting;
        
        // Загружаем связи для отображения
        $setting->load(['media', 'attachment']);

        return [
            'setting' => $setting,
        ];
    }

    /**
     * Display header name.
     *
     * @return string|null
     */
    public function name(): ?string
    {
        return __('View Welcome Screen Media');
    }

    /**
     * Display header description.
     *
     * @return string|null
     */
    public function description(): ?string
    {
        return $this->setting?->title ?? __('Media preview');
    }

    /**
     * Button commands.
     *
     * @return \Orchid\Screen\Action[]
     */
    public function commandBar(): iterable
    {
        return [
            Link::make(__('Edit'))
                ->icon('pencil')
                ->route('platform.systems.welcome-screen.edit', $this->setting)
                ->canSee($this->setting !== null),
            
            Link::make(__('Download'))
                ->icon('cloud-download')
                ->href($this->setting?->media_url ?? '#')
                ->download()
                ->canSee($this->setting !== null && $this->setting->media_url !== null),
            
            Link::make(__('Open in New Tab'))
                ->icon('link')
                ->href($this->setting?->media_url ?? '#')
                ->target('_blank')
                ->canSee($this->setting !== null && $this->setting->media_url !== null),
            
            Link::make(__('Back to List'))
                ->icon('arrow-left')
                ->route('platform.systems.welcome-screen'),
        ];
    }

    /**
     * Views.
     *
     * @return \Orchid\Screen\Layout[]|string[]
     */
    public function layout(): iterable
    {
        return [
            Layout::rows([
                Label::make('info')
                    ->title(__('Welcome Screen Information'))
                    ->value(function ($query) {
                        $setting = $query['setting'];
                        return '
                            <div style="background: #f8f9fa; padding: 20px; border-radius: 8px; margin-bottom: 20px;">
                                <div style="display: grid; grid-template-columns: 150px 1fr; gap: 10px; margin-bottom: 15px;">
                                    <strong>' . __('Title') . ':</strong>
                                    <span>' . htmlspecialchars($setting->title ?? '-') . '</span>
                                    
                                    <strong>' . __('Description') . ':</strong>
                                    <span>' . htmlspecialchars($setting->description ?? '-') . '</span>
                                    
                                    <strong>' . __('Language') . ':</strong>
                                    <span>' . htmlspecialchars($setting->language ?? '-') . '</span>
                                    
                                    <strong>' . __('Media Type') . ':</strong>
                                    <span><span class="badge ' . (($setting->media_type ?? 'image') === 'video' ? 'bg-primary' : 'bg-info') . '">' . ucfirst($setting->media_type ?? 'image') . '</span></span>
                                    
                                    <strong>' . __('Status') . ':</strong>
                                    <span>' . ($setting->is_active ? '<span class="badge bg-success">Active</span>' : '<span class="badge bg-secondary">Inactive</span>') . '</span>
                                    
                                    <strong>' . __('Created') . ':</strong>
                                    <span>' . ($setting->created_at ? $setting->created_at->format('Y-m-d H:i:s') : '-') . '</span>
                                    
                                    <strong>' . __('Updated') . ':</strong>
                                    <span>' . ($setting->updated_at ? $setting->updated_at->format('Y-m-d H:i:s') : '-') . '</span>
                                </div>
                            </div>
                        ';
                    }),

                Label::make('media_preview')
                    ->title(__('Media Preview'))
                    ->value(function ($query) {
                        $setting = $query['setting'];
                        
                        if (!$setting->media_url) {
                            return '<div style="padding: 40px; text-align: center; background: #f8f9fa; border-radius: 8px;">
                                <p style="color: #999; font-size: 16px;">' . __('No media file uploaded') . '</p>
                            </div>';
                        }
                        
                        $url = $setting->media_url;
                        $type = $setting->media_type ?? 'image';
                        
                        if ($type === 'video') {
                            return '
                                <div style="background: #000; padding: 20px; border-radius: 8px; text-align: center;">
                                    <video controls style="max-width: 100%; max-height: 80vh; border-radius: 8px;" autoplay muted loop>
                                        <source src="' . htmlspecialchars($url) . '" type="video/mp4">
                                        ' . __('Your browser does not support video playback.') . '
                                    </video>
                                    <div style="margin-top: 15px; padding: 10px; background: rgba(255,255,255,0.1); border-radius: 4px;">
                                        <small style="color: #fff; font-family: monospace; word-break: break-all;">' . htmlspecialchars($url) . '</small>
                                    </div>
                                </div>
                            ';
                        } else {
                            return '
                                <div style="background: #f8f9fa; padding: 20px; border-radius: 8px; text-align: center;">
                                    <img src="' . htmlspecialchars($url) . '" style="max-width: 100%; height: auto; border-radius: 8px; box-shadow: 0 4px 6px rgba(0,0,0,0.1);" alt="' . htmlspecialchars($setting->title ?? 'Welcome screen media') . '">
                                    <div style="margin-top: 15px; padding: 10px; background: #e9ecef; border-radius: 4px;">
                                        <small style="color: #666; font-family: monospace; word-break: break-all;">' . htmlspecialchars($url) . '</small>
                                    </div>
                                </div>
                            ';
                        }
                    }),
            ]),
        ];
    }
}

