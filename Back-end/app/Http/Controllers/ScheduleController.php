<?php

namespace App\Http\Controllers;

use App\Exceptions\QuotaExceededException;
use App\Http\Requests\StoreScheduleRequest;
use App\Models\Schedule;
use App\Services\ScheduleService;
use Exception;
use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class ScheduleController extends Controller
{
    protected $scheduleService;

    public function __construct(ScheduleService $scheduleService)
    {
        $this->scheduleService = $scheduleService;
    }

    /**
     * GET: Melihat jadwal berdasarkan Pairing.
     * Baik Mentor maupun Mentee bisa mengakses ini, asalkan mereka bagian dari Pairing tersebut.
     */
    public function index(Request $request)
    {
        $user = Auth::user();

        $query = Schedule::with([
            'pairing:id,mentor_id,mentee_id,subscription_name',
            'pairing.mentor:id,name,email,avatar,phone',
            'pairing.mentee:id,name,email,avatar,phone'
        ]);

        if (!$user->hasRole('Admin')) {
            $query->whereHas('pairing', function ($q) use ($user) {
                $q->where('mentor_id', $user->id)
                  ->orWhere('mentee_id', $user->id);
            });
        }

        $schedules = $query->orderBy('start_time', 'asc')->get();

        return response()->json([
            'status' => 'success',
            'data' => $schedules
        ], 200);
    }

    /**
     * POST: Mentor membuat jadwal baru
     */
    public function store(StoreScheduleRequest $request)
    {
        try {
            $user = Auth::user();
            $schedule = $this->scheduleService->createSchedule($request->validated(), $user);

            return response()->json([
                'status' => 'success',
                'message' => 'Jadwal mentoring berhasil dibuat.',
                'data' => $schedule
            ], 201);
        } catch (QuotaExceededException $e) {
            return $e->toResponse();
        } catch (AuthorizationException $e) {
            return response()->json([
                'status' => 'error',
                'message' => \App\Support\SafeError::message($e)
            ], 403);
        } catch (Exception $e) {
            $statusCode = $e->getCode() === 403 ? 403 : 400;
            return response()->json([
                'status' => 'error',
                'message' => \App\Support\SafeError::message($e)
            ], $statusCode);
        }
    }

    /**
     * PUT/PATCH: Mentor mengubah jadwal
     */
    public function update(StoreScheduleRequest $request, Schedule $schedule)
    {
        try {
            $user = Auth::user();
            $updatedSchedule = $this->scheduleService->updateSchedule($schedule, $request->validated(), $user);

            return response()->json([
                'status' => 'success',
                'message' => 'Jadwal mentoring berhasil diperbarui.',
                'data' => $updatedSchedule
            ], 200);
        } catch (QuotaExceededException $e) {
            return $e->toResponse();
        } catch (AuthorizationException $e) {
            return response()->json([
                'status' => 'error',
                'message' => \App\Support\SafeError::message($e)
            ], 403);
        } catch (Exception $e) {
            $statusCode = $e->getCode() === 403 ? 403 : 400;
            return response()->json([
                'status' => 'error',
                'message' => \App\Support\SafeError::message($e)
            ], $statusCode);
        }
    }

    /**
     * PATCH: Mentor mengubah status jadwal (completed/cancelled) dan menyimpan notulensi
     */
    public function updateStatus(Request $request, Schedule $schedule)
    {
        $request->validate([
            'status' => 'required|string',
            'session_notes' => 'nullable|string',
            'attendance_status' => 'nullable|string'
        ]);

        try {
            $user = Auth::user();
            $updatedSchedule = $this->scheduleService->updateStatus(
                $schedule,
                $request->status,
                $user,
                $request->input('session_notes'),
                $request->input('attendance_status')
            );

            return response()->json([
                'status' => 'success',
                'message' => 'Status jadwal dan catatan bimbingan berhasil diperbarui.',
                'data' => $updatedSchedule
            ], 200);
        } catch (QuotaExceededException $e) {
            return $e->toResponse();
        } catch (AuthorizationException $e) {
            return response()->json([
                'status' => 'error',
                'message' => \App\Support\SafeError::message($e)
            ], 403);
        } catch (Exception $e) {
            $statusCode = $e->getCode() === 403 ? 403 : 400;
            return response()->json([
                'status' => 'error',
                'message' => \App\Support\SafeError::message($e)
            ], $statusCode);
        }
    }

    /**
     * DELETE: Mentor menghapus jadwal
     */
    public function destroy(Schedule $schedule)
    {
        try {
            $user = Auth::user();
            $this->scheduleService->deleteSchedule($schedule, $user);

            return response()->json([
                'status' => 'success',
                'message' => 'Jadwal mentoring berhasil dihapus.'
            ], 200);
        } catch (QuotaExceededException $e) {
            return $e->toResponse();
        } catch (AuthorizationException $e) {
            return response()->json([
                'status' => 'error',
                'message' => \App\Support\SafeError::message($e)
            ], 403);
        } catch (Exception $e) {
            return response()->json([
                'status' => 'error',
                'message' => \App\Support\SafeError::message($e)
            ], $e->getCode() === 403 ? 403 : 400);
        }
    }
}
