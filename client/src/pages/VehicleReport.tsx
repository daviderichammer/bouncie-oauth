import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { trpc } from "@/lib/trpc";
import { formatDistanceToNow } from "date-fns";
import { Car, MapPin, Clock, Loader2, ExternalLink } from "lucide-react";
import { getLoginUrl } from "@/const";

export default function VehicleReport() {
  const { isAuthenticated, loading: authLoading } = useAuth();
  const { data: authStatus, isLoading: statusLoading } = trpc.bouncie.getAuthStatus.useQuery(
    undefined,
    { enabled: isAuthenticated }
  );
  const { data: vehicleReports, isLoading: reportsLoading } = trpc.bouncie.getVehicleReport.useQuery(
    undefined,
    { enabled: isAuthenticated && authStatus?.isAuthorized }
  );

  if (authLoading || statusLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <Card className="max-w-md w-full">
          <CardHeader>
            <CardTitle>Sign In Required</CardTitle>
            <CardDescription>Please sign in to view your vehicle report</CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild className="w-full">
              <a href={getLoginUrl()}>Sign In</a>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const clientId = "drive-bouncie";
  const redirectUri = `${window.location.origin}/callback`;
  const authUrl = `https://auth.bouncie.com/dialog/authorize?client_id=${clientId}&redirect_uri=${encodeURIComponent(redirectUri)}&response_type=code`;

  if (!authStatus?.isAuthorized) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <Card className="max-w-md w-full">
          <CardHeader>
            <CardTitle>Connect to Bouncie</CardTitle>
            <CardDescription>
              Authorize this application to access your Bouncie vehicle data
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild className="w-full">
              <a href={authUrl}>Connect Bouncie Account</a>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (reportsLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4" />
          <p className="text-muted-foreground">Loading vehicle data...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background p-4 md:p-8">
      <div className="max-w-6xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">Vehicle Report</h1>
          <p className="text-muted-foreground">
            Last updated: {new Date().toLocaleString()}
          </p>
        </div>

        {!vehicleReports || vehicleReports.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center">
              <Car className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
              <p className="text-muted-foreground">No vehicles found</p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {vehicleReports.map((report: any, idx: number) => {
              const vehicle = report.vehicle;
              const lastTrip = report.lastTrip;
              const endTime = lastTrip?.endTime || lastTrip?.startTime;
              const endLocation = lastTrip?.endLocation || lastTrip?.startLocation;

              return (
                <Card key={vehicle.imei || idx}>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Car className="h-5 w-5" />
                      {vehicle.nickName || "Unknown Vehicle"}
                    </CardTitle>
                    <CardDescription>
                      {vehicle.model?.year} {vehicle.model?.make} {vehicle.model?.model}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div>
                      <p className="text-sm font-medium mb-1">VIN</p>
                      <p className="text-sm text-muted-foreground font-mono">
                        {vehicle.vin || "N/A"}
                      </p>
                    </div>

                    <div className="flex items-start gap-2">
                      <Clock className="h-4 w-4 mt-0.5 text-muted-foreground" />
                      <div className="flex-1">
                        <p className="text-sm font-medium mb-1">Last Movement</p>
                        {endTime ? (
                          <p className="text-sm text-muted-foreground">
                            {formatDistanceToNow(new Date(endTime), { addSuffix: true })}
                          </p>
                        ) : (
                          <p className="text-sm text-muted-foreground">No trip data</p>
                        )}
                      </div>
                    </div>

                    {endLocation && endLocation.lat && endLocation.lon && (
                      <div className="flex items-start gap-2">
                        <MapPin className="h-4 w-4 mt-0.5 text-muted-foreground" />
                        <div className="flex-1">
                          <p className="text-sm font-medium mb-1">Current Location</p>
                          <p className="text-sm text-muted-foreground mb-2">
                            {endLocation.lat.toFixed(6)}, {endLocation.lon.toFixed(6)}
                          </p>
                          <Button
                            variant="outline"
                            size="sm"
                            asChild
                          >
                            <a
                              href={`https://www.google.com/maps?q=${endLocation.lat},${endLocation.lon}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex items-center gap-1"
                            >
                              View on Map
                              <ExternalLink className="h-3 w-3" />
                            </a>
                          </Button>
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
