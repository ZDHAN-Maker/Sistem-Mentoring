<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreLearningActivityRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $activity = $this->route('learningActivity');
        $activityId = is_object($activity) ? $activity->id : $activity;

        return [
            'title' => [
                'required',
                'string',
                'max:255',
                Rule::unique('learning_activities', 'title')->ignore($activityId),
            ],
            'description' => ['nullable', 'string'],
        ];
    }
}
