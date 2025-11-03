import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, protectedProcedure, router } from "./_core/trpc";
import { z } from "zod";
import { getBouncieTokenByUserId, upsertBouncieToken } from "./db";

export const appRouter = router({
    // if you need to use socket.io, read and register route in server/_core/index.ts, all api should start with '/api/' so that the gateway can route correctly
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
  }),

  bouncie: router({
    exchangeToken: protectedProcedure
      .input(z.object({ code: z.string() }))
      .mutation(async ({ ctx, input }) => {
        const clientId = process.env.BOUNCIE_CLIENT_ID;
        const clientSecret = process.env.BOUNCIE_CLIENT_SECRET;
        
        if (!clientId || !clientSecret) {
          throw new Error("Bouncie credentials not configured");
        }

        // Exchange authorization code for access token
        const response = await fetch("https://auth.bouncie.com/oauth/token", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            client_id: clientId,
            client_secret: clientSecret,
            grant_type: "authorization_code",
            code: input.code,
            redirect_uri: `${ctx.req.protocol}://${ctx.req.get('host')}/callback`,
          }),
        });

        if (!response.ok) {
          const errorText = await response.text();
          throw new Error(`Failed to exchange token: ${errorText}`);
        }

        const data = await response.json();
        
        // Store token in database
        await upsertBouncieToken({
          userId: ctx.user.id,
          accessToken: data.access_token,
          tokenType: data.token_type,
          expiresIn: data.expires_in,
          authorizationCode: input.code,
        });

        return { success: true };
      }),
    
    getAuthStatus: protectedProcedure.query(async ({ ctx }) => {
      const token = await getBouncieTokenByUserId(ctx.user.id);
      return {
        isAuthorized: !!token,
        tokenCreatedAt: token?.createdAt,
      };
    }),

    getVehicles: protectedProcedure.query(async ({ ctx }) => {
      const token = await getBouncieTokenByUserId(ctx.user.id);
      
      if (!token) {
        throw new Error("Not authorized with Bouncie");
      }

      const response = await fetch("https://api.bouncie.dev/v1/vehicles", {
        headers: {
          Authorization: token.accessToken,
          "Content-Type": "application/json",
        },
      });

      if (!response.ok) {
        throw new Error(`Failed to fetch vehicles: ${response.statusText}`);
      }

      return await response.json();
    }),

    getVehicleReport: protectedProcedure.query(async ({ ctx }) => {
      const token = await getBouncieTokenByUserId(ctx.user.id);
      
      if (!token) {
        throw new Error("Not authorized with Bouncie");
      }

      // Fetch vehicles
      const vehiclesResponse = await fetch("https://api.bouncie.dev/v1/vehicles", {
        headers: {
          Authorization: token.accessToken,
          "Content-Type": "application/json",
        },
      });

      if (!vehiclesResponse.ok) {
        throw new Error(`Failed to fetch vehicles: ${vehiclesResponse.statusText}`);
      }

      const vehicles = await vehiclesResponse.json();

      // For each vehicle, get the latest trip
      const vehicleReports = await Promise.all(
        vehicles.map(async (vehicle: any) => {
          try {
            const tripsResponse = await fetch(
              `https://api.bouncie.dev/v1/trips?imei=${vehicle.imei}&limit=1`,
              {
                headers: {
                  Authorization: token.accessToken,
                  "Content-Type": "application/json",
                },
              }
            );

            let lastTrip = null;
            if (tripsResponse.ok) {
              const trips = await tripsResponse.json();
              lastTrip = trips.length > 0 ? trips[0] : null;
            }

            return {
              vehicle,
              lastTrip,
            };
          } catch (error) {
            console.error(`Error fetching trips for ${vehicle.imei}:`, error);
            return {
              vehicle,
              lastTrip: null,
            };
          }
        })
      );

      return vehicleReports;
    }),
  }),
});

export type AppRouter = typeof appRouter;
