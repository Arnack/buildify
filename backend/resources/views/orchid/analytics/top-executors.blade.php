<div class="bg-white rounded shadow-sm p-4 mb-3">
    <h3 class="text-muted mb-3">Top Executors</h3>
    <div class="table-responsive">
        <table class="table">
            <thead>
                <tr>
                    <th>Executor</th>
                    <th>Completed Orders</th>
                    <th>Rating</th>
                    <th>Registered</th>
                </tr>
            </thead>
            <tbody>
                @forelse($top_executors ?? [] as $executor)
                    <tr>
                        <td>{{ $executor->name }}</td>
                        <td>{{ $executor->completed_orders_count ?? 0 }}</td>
                        <td>
                            @if($executor->executor_rating && is_numeric($executor->executor_rating))
                                {{ round((float)$executor->executor_rating, 1) }}
                            @else
                                None
                            @endif
                        </td>
                        <td>{{ $executor->created_at->format('d.m.Y') }}</td>
                    </tr>
                @empty
                    <tr>
                        <td colspan="4" class="text-center text-muted">No executors found</td>
                    </tr>
                @endforelse
            </tbody>
        </table>
    </div>
</div>
