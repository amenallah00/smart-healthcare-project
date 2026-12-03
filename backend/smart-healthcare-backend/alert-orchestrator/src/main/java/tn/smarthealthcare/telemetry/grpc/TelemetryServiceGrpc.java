package tn.smarthealthcare.telemetry.grpc;

import static io.grpc.MethodDescriptor.generateFullMethodName;

/**
 * <pre>
 * ============================================================
 *  Service 4 - Telemetrie medicale &amp; alertes urgence temps reel
 * ============================================================
 * </pre>
 */
@javax.annotation.Generated(
    value = "by gRPC proto compiler (version 1.62.2)",
    comments = "Source: telemetry.proto")
@io.grpc.stub.annotations.GrpcGenerated
public final class TelemetryServiceGrpc {

  private TelemetryServiceGrpc() {}

  public static final java.lang.String SERVICE_NAME = "smarthealthcare.telemetry.v1.TelemetryService";

  // Static method descriptors that strictly reflect the proto.
  private static volatile io.grpc.MethodDescriptor<tn.smarthealthcare.telemetry.grpc.VitalSigns,
      tn.smarthealthcare.telemetry.grpc.VitalAck> getStreamVitalsMethod;

  @io.grpc.stub.annotations.RpcMethod(
      fullMethodName = SERVICE_NAME + '/' + "StreamVitals",
      requestType = tn.smarthealthcare.telemetry.grpc.VitalSigns.class,
      responseType = tn.smarthealthcare.telemetry.grpc.VitalAck.class,
      methodType = io.grpc.MethodDescriptor.MethodType.BIDI_STREAMING)
  public static io.grpc.MethodDescriptor<tn.smarthealthcare.telemetry.grpc.VitalSigns,
      tn.smarthealthcare.telemetry.grpc.VitalAck> getStreamVitalsMethod() {
    io.grpc.MethodDescriptor<tn.smarthealthcare.telemetry.grpc.VitalSigns, tn.smarthealthcare.telemetry.grpc.VitalAck> getStreamVitalsMethod;
    if ((getStreamVitalsMethod = TelemetryServiceGrpc.getStreamVitalsMethod) == null) {
      synchronized (TelemetryServiceGrpc.class) {
        if ((getStreamVitalsMethod = TelemetryServiceGrpc.getStreamVitalsMethod) == null) {
          TelemetryServiceGrpc.getStreamVitalsMethod = getStreamVitalsMethod =
              io.grpc.MethodDescriptor.<tn.smarthealthcare.telemetry.grpc.VitalSigns, tn.smarthealthcare.telemetry.grpc.VitalAck>newBuilder()
              .setType(io.grpc.MethodDescriptor.MethodType.BIDI_STREAMING)
              .setFullMethodName(generateFullMethodName(SERVICE_NAME, "StreamVitals"))
              .setSampledToLocalTracing(true)
              .setRequestMarshaller(io.grpc.protobuf.ProtoUtils.marshaller(
                  tn.smarthealthcare.telemetry.grpc.VitalSigns.getDefaultInstance()))
              .setResponseMarshaller(io.grpc.protobuf.ProtoUtils.marshaller(
                  tn.smarthealthcare.telemetry.grpc.VitalAck.getDefaultInstance()))
              .setSchemaDescriptor(new TelemetryServiceMethodDescriptorSupplier("StreamVitals"))
              .build();
        }
      }
    }
    return getStreamVitalsMethod;
  }

  private static volatile io.grpc.MethodDescriptor<tn.smarthealthcare.telemetry.grpc.SubscribeRequest,
      tn.smarthealthcare.telemetry.grpc.EmergencyAlert> getSubscribeAlertsMethod;

  @io.grpc.stub.annotations.RpcMethod(
      fullMethodName = SERVICE_NAME + '/' + "SubscribeAlerts",
      requestType = tn.smarthealthcare.telemetry.grpc.SubscribeRequest.class,
      responseType = tn.smarthealthcare.telemetry.grpc.EmergencyAlert.class,
      methodType = io.grpc.MethodDescriptor.MethodType.SERVER_STREAMING)
  public static io.grpc.MethodDescriptor<tn.smarthealthcare.telemetry.grpc.SubscribeRequest,
      tn.smarthealthcare.telemetry.grpc.EmergencyAlert> getSubscribeAlertsMethod() {
    io.grpc.MethodDescriptor<tn.smarthealthcare.telemetry.grpc.SubscribeRequest, tn.smarthealthcare.telemetry.grpc.EmergencyAlert> getSubscribeAlertsMethod;
    if ((getSubscribeAlertsMethod = TelemetryServiceGrpc.getSubscribeAlertsMethod) == null) {
      synchronized (TelemetryServiceGrpc.class) {
        if ((getSubscribeAlertsMethod = TelemetryServiceGrpc.getSubscribeAlertsMethod) == null) {
          TelemetryServiceGrpc.getSubscribeAlertsMethod = getSubscribeAlertsMethod =
              io.grpc.MethodDescriptor.<tn.smarthealthcare.telemetry.grpc.SubscribeRequest, tn.smarthealthcare.telemetry.grpc.EmergencyAlert>newBuilder()
              .setType(io.grpc.MethodDescriptor.MethodType.SERVER_STREAMING)
              .setFullMethodName(generateFullMethodName(SERVICE_NAME, "SubscribeAlerts"))
              .setSampledToLocalTracing(true)
              .setRequestMarshaller(io.grpc.protobuf.ProtoUtils.marshaller(
                  tn.smarthealthcare.telemetry.grpc.SubscribeRequest.getDefaultInstance()))
              .setResponseMarshaller(io.grpc.protobuf.ProtoUtils.marshaller(
                  tn.smarthealthcare.telemetry.grpc.EmergencyAlert.getDefaultInstance()))
              .setSchemaDescriptor(new TelemetryServiceMethodDescriptorSupplier("SubscribeAlerts"))
              .build();
        }
      }
    }
    return getSubscribeAlertsMethod;
  }

  private static volatile io.grpc.MethodDescriptor<tn.smarthealthcare.telemetry.grpc.PatientRef,
      tn.smarthealthcare.telemetry.grpc.VitalSigns> getGetLastVitalsMethod;

  @io.grpc.stub.annotations.RpcMethod(
      fullMethodName = SERVICE_NAME + '/' + "GetLastVitals",
      requestType = tn.smarthealthcare.telemetry.grpc.PatientRef.class,
      responseType = tn.smarthealthcare.telemetry.grpc.VitalSigns.class,
      methodType = io.grpc.MethodDescriptor.MethodType.UNARY)
  public static io.grpc.MethodDescriptor<tn.smarthealthcare.telemetry.grpc.PatientRef,
      tn.smarthealthcare.telemetry.grpc.VitalSigns> getGetLastVitalsMethod() {
    io.grpc.MethodDescriptor<tn.smarthealthcare.telemetry.grpc.PatientRef, tn.smarthealthcare.telemetry.grpc.VitalSigns> getGetLastVitalsMethod;
    if ((getGetLastVitalsMethod = TelemetryServiceGrpc.getGetLastVitalsMethod) == null) {
      synchronized (TelemetryServiceGrpc.class) {
        if ((getGetLastVitalsMethod = TelemetryServiceGrpc.getGetLastVitalsMethod) == null) {
          TelemetryServiceGrpc.getGetLastVitalsMethod = getGetLastVitalsMethod =
              io.grpc.MethodDescriptor.<tn.smarthealthcare.telemetry.grpc.PatientRef, tn.smarthealthcare.telemetry.grpc.VitalSigns>newBuilder()
              .setType(io.grpc.MethodDescriptor.MethodType.UNARY)
              .setFullMethodName(generateFullMethodName(SERVICE_NAME, "GetLastVitals"))
              .setSampledToLocalTracing(true)
              .setRequestMarshaller(io.grpc.protobuf.ProtoUtils.marshaller(
                  tn.smarthealthcare.telemetry.grpc.PatientRef.getDefaultInstance()))
              .setResponseMarshaller(io.grpc.protobuf.ProtoUtils.marshaller(
                  tn.smarthealthcare.telemetry.grpc.VitalSigns.getDefaultInstance()))
              .setSchemaDescriptor(new TelemetryServiceMethodDescriptorSupplier("GetLastVitals"))
              .build();
        }
      }
    }
    return getGetLastVitalsMethod;
  }

  private static volatile io.grpc.MethodDescriptor<tn.smarthealthcare.telemetry.grpc.RecentAlertsRequest,
      tn.smarthealthcare.telemetry.grpc.RecentAlertsResponse> getGetRecentAlertsMethod;

  @io.grpc.stub.annotations.RpcMethod(
      fullMethodName = SERVICE_NAME + '/' + "GetRecentAlerts",
      requestType = tn.smarthealthcare.telemetry.grpc.RecentAlertsRequest.class,
      responseType = tn.smarthealthcare.telemetry.grpc.RecentAlertsResponse.class,
      methodType = io.grpc.MethodDescriptor.MethodType.UNARY)
  public static io.grpc.MethodDescriptor<tn.smarthealthcare.telemetry.grpc.RecentAlertsRequest,
      tn.smarthealthcare.telemetry.grpc.RecentAlertsResponse> getGetRecentAlertsMethod() {
    io.grpc.MethodDescriptor<tn.smarthealthcare.telemetry.grpc.RecentAlertsRequest, tn.smarthealthcare.telemetry.grpc.RecentAlertsResponse> getGetRecentAlertsMethod;
    if ((getGetRecentAlertsMethod = TelemetryServiceGrpc.getGetRecentAlertsMethod) == null) {
      synchronized (TelemetryServiceGrpc.class) {
        if ((getGetRecentAlertsMethod = TelemetryServiceGrpc.getGetRecentAlertsMethod) == null) {
          TelemetryServiceGrpc.getGetRecentAlertsMethod = getGetRecentAlertsMethod =
              io.grpc.MethodDescriptor.<tn.smarthealthcare.telemetry.grpc.RecentAlertsRequest, tn.smarthealthcare.telemetry.grpc.RecentAlertsResponse>newBuilder()
              .setType(io.grpc.MethodDescriptor.MethodType.UNARY)
              .setFullMethodName(generateFullMethodName(SERVICE_NAME, "GetRecentAlerts"))
              .setSampledToLocalTracing(true)
              .setRequestMarshaller(io.grpc.protobuf.ProtoUtils.marshaller(
                  tn.smarthealthcare.telemetry.grpc.RecentAlertsRequest.getDefaultInstance()))
              .setResponseMarshaller(io.grpc.protobuf.ProtoUtils.marshaller(
                  tn.smarthealthcare.telemetry.grpc.RecentAlertsResponse.getDefaultInstance()))
              .setSchemaDescriptor(new TelemetryServiceMethodDescriptorSupplier("GetRecentAlerts"))
              .build();
        }
      }
    }
    return getGetRecentAlertsMethod;
  }

  /**
   * Creates a new async stub that supports all call types for the service
   */
  public static TelemetryServiceStub newStub(io.grpc.Channel channel) {
    io.grpc.stub.AbstractStub.StubFactory<TelemetryServiceStub> factory =
      new io.grpc.stub.AbstractStub.StubFactory<TelemetryServiceStub>() {
        @java.lang.Override
        public TelemetryServiceStub newStub(io.grpc.Channel channel, io.grpc.CallOptions callOptions) {
          return new TelemetryServiceStub(channel, callOptions);
        }
      };
    return TelemetryServiceStub.newStub(factory, channel);
  }

  /**
   * Creates a new blocking-style stub that supports unary and streaming output calls on the service
   */
  public static TelemetryServiceBlockingStub newBlockingStub(
      io.grpc.Channel channel) {
    io.grpc.stub.AbstractStub.StubFactory<TelemetryServiceBlockingStub> factory =
      new io.grpc.stub.AbstractStub.StubFactory<TelemetryServiceBlockingStub>() {
        @java.lang.Override
        public TelemetryServiceBlockingStub newStub(io.grpc.Channel channel, io.grpc.CallOptions callOptions) {
          return new TelemetryServiceBlockingStub(channel, callOptions);
        }
      };
    return TelemetryServiceBlockingStub.newStub(factory, channel);
  }

  /**
   * Creates a new ListenableFuture-style stub that supports unary calls on the service
   */
  public static TelemetryServiceFutureStub newFutureStub(
      io.grpc.Channel channel) {
    io.grpc.stub.AbstractStub.StubFactory<TelemetryServiceFutureStub> factory =
      new io.grpc.stub.AbstractStub.StubFactory<TelemetryServiceFutureStub>() {
        @java.lang.Override
        public TelemetryServiceFutureStub newStub(io.grpc.Channel channel, io.grpc.CallOptions callOptions) {
          return new TelemetryServiceFutureStub(channel, callOptions);
        }
      };
    return TelemetryServiceFutureStub.newStub(factory, channel);
  }

  /**
   * <pre>
   * ============================================================
   *  Service 4 - Telemetrie medicale &amp; alertes urgence temps reel
   * ============================================================
   * </pre>
   */
  public interface AsyncService {

    /**
     * <pre>
     * Streaming bidirectionnel : le capteur IoT envoie ses constantes en continu,
     * la centrale repond a chaque mesure par un accuse (OK / alerte detectee).
     * </pre>
     */
    default io.grpc.stub.StreamObserver<tn.smarthealthcare.telemetry.grpc.VitalSigns> streamVitals(
        io.grpc.stub.StreamObserver<tn.smarthealthcare.telemetry.grpc.VitalAck> responseObserver) {
      return io.grpc.stub.ServerCalls.asyncUnimplementedStreamingCall(getStreamVitalsMethod(), responseObserver);
    }

    /**
     * <pre>
     * Server-streaming : la centrale (orchestrateur, tableau de bord) s'abonne
     * et recoit immediatement chaque alerte prioritaire.
     * </pre>
     */
    default void subscribeAlerts(tn.smarthealthcare.telemetry.grpc.SubscribeRequest request,
        io.grpc.stub.StreamObserver<tn.smarthealthcare.telemetry.grpc.EmergencyAlert> responseObserver) {
      io.grpc.stub.ServerCalls.asyncUnimplementedUnaryCall(getSubscribeAlertsMethod(), responseObserver);
    }

    /**
     * <pre>
     * Unary : derniere mesure connue d'un patient.
     * </pre>
     */
    default void getLastVitals(tn.smarthealthcare.telemetry.grpc.PatientRef request,
        io.grpc.stub.StreamObserver<tn.smarthealthcare.telemetry.grpc.VitalSigns> responseObserver) {
      io.grpc.stub.ServerCalls.asyncUnimplementedUnaryCall(getGetLastVitalsMethod(), responseObserver);
    }

    /**
     * <pre>
     * Unary : historique recent des alertes.
     * </pre>
     */
    default void getRecentAlerts(tn.smarthealthcare.telemetry.grpc.RecentAlertsRequest request,
        io.grpc.stub.StreamObserver<tn.smarthealthcare.telemetry.grpc.RecentAlertsResponse> responseObserver) {
      io.grpc.stub.ServerCalls.asyncUnimplementedUnaryCall(getGetRecentAlertsMethod(), responseObserver);
    }
  }

  /**
   * Base class for the server implementation of the service TelemetryService.
   * <pre>
   * ============================================================
   *  Service 4 - Telemetrie medicale &amp; alertes urgence temps reel
   * ============================================================
   * </pre>
   */
  public static abstract class TelemetryServiceImplBase
      implements io.grpc.BindableService, AsyncService {

    @java.lang.Override public final io.grpc.ServerServiceDefinition bindService() {
      return TelemetryServiceGrpc.bindService(this);
    }
  }

  /**
   * A stub to allow clients to do asynchronous rpc calls to service TelemetryService.
   * <pre>
   * ============================================================
   *  Service 4 - Telemetrie medicale &amp; alertes urgence temps reel
   * ============================================================
   * </pre>
   */
  public static final class TelemetryServiceStub
      extends io.grpc.stub.AbstractAsyncStub<TelemetryServiceStub> {
    private TelemetryServiceStub(
        io.grpc.Channel channel, io.grpc.CallOptions callOptions) {
      super(channel, callOptions);
    }

    @java.lang.Override
    protected TelemetryServiceStub build(
        io.grpc.Channel channel, io.grpc.CallOptions callOptions) {
      return new TelemetryServiceStub(channel, callOptions);
    }

    /**
     * <pre>
     * Streaming bidirectionnel : le capteur IoT envoie ses constantes en continu,
     * la centrale repond a chaque mesure par un accuse (OK / alerte detectee).
     * </pre>
     */
    public io.grpc.stub.StreamObserver<tn.smarthealthcare.telemetry.grpc.VitalSigns> streamVitals(
        io.grpc.stub.StreamObserver<tn.smarthealthcare.telemetry.grpc.VitalAck> responseObserver) {
      return io.grpc.stub.ClientCalls.asyncBidiStreamingCall(
          getChannel().newCall(getStreamVitalsMethod(), getCallOptions()), responseObserver);
    }

    /**
     * <pre>
     * Server-streaming : la centrale (orchestrateur, tableau de bord) s'abonne
     * et recoit immediatement chaque alerte prioritaire.
     * </pre>
     */
    public void subscribeAlerts(tn.smarthealthcare.telemetry.grpc.SubscribeRequest request,
        io.grpc.stub.StreamObserver<tn.smarthealthcare.telemetry.grpc.EmergencyAlert> responseObserver) {
      io.grpc.stub.ClientCalls.asyncServerStreamingCall(
          getChannel().newCall(getSubscribeAlertsMethod(), getCallOptions()), request, responseObserver);
    }

    /**
     * <pre>
     * Unary : derniere mesure connue d'un patient.
     * </pre>
     */
    public void getLastVitals(tn.smarthealthcare.telemetry.grpc.PatientRef request,
        io.grpc.stub.StreamObserver<tn.smarthealthcare.telemetry.grpc.VitalSigns> responseObserver) {
      io.grpc.stub.ClientCalls.asyncUnaryCall(
          getChannel().newCall(getGetLastVitalsMethod(), getCallOptions()), request, responseObserver);
    }

    /**
     * <pre>
     * Unary : historique recent des alertes.
     * </pre>
     */
    public void getRecentAlerts(tn.smarthealthcare.telemetry.grpc.RecentAlertsRequest request,
        io.grpc.stub.StreamObserver<tn.smarthealthcare.telemetry.grpc.RecentAlertsResponse> responseObserver) {
      io.grpc.stub.ClientCalls.asyncUnaryCall(
          getChannel().newCall(getGetRecentAlertsMethod(), getCallOptions()), request, responseObserver);
    }
  }

  /**
   * A stub to allow clients to do synchronous rpc calls to service TelemetryService.
   * <pre>
   * ============================================================
   *  Service 4 - Telemetrie medicale &amp; alertes urgence temps reel
   * ============================================================
   * </pre>
   */
  public static final class TelemetryServiceBlockingStub
      extends io.grpc.stub.AbstractBlockingStub<TelemetryServiceBlockingStub> {
    private TelemetryServiceBlockingStub(
        io.grpc.Channel channel, io.grpc.CallOptions callOptions) {
      super(channel, callOptions);
    }

    @java.lang.Override
    protected TelemetryServiceBlockingStub build(
        io.grpc.Channel channel, io.grpc.CallOptions callOptions) {
      return new TelemetryServiceBlockingStub(channel, callOptions);
    }

    /**
     * <pre>
     * Server-streaming : la centrale (orchestrateur, tableau de bord) s'abonne
     * et recoit immediatement chaque alerte prioritaire.
     * </pre>
     */
    public java.util.Iterator<tn.smarthealthcare.telemetry.grpc.EmergencyAlert> subscribeAlerts(
        tn.smarthealthcare.telemetry.grpc.SubscribeRequest request) {
      return io.grpc.stub.ClientCalls.blockingServerStreamingCall(
          getChannel(), getSubscribeAlertsMethod(), getCallOptions(), request);
    }

    /**
     * <pre>
     * Unary : derniere mesure connue d'un patient.
     * </pre>
     */
    public tn.smarthealthcare.telemetry.grpc.VitalSigns getLastVitals(tn.smarthealthcare.telemetry.grpc.PatientRef request) {
      return io.grpc.stub.ClientCalls.blockingUnaryCall(
          getChannel(), getGetLastVitalsMethod(), getCallOptions(), request);
    }

    /**
     * <pre>
     * Unary : historique recent des alertes.
     * </pre>
     */
    public tn.smarthealthcare.telemetry.grpc.RecentAlertsResponse getRecentAlerts(tn.smarthealthcare.telemetry.grpc.RecentAlertsRequest request) {
      return io.grpc.stub.ClientCalls.blockingUnaryCall(
          getChannel(), getGetRecentAlertsMethod(), getCallOptions(), request);
    }
  }

  /**
   * A stub to allow clients to do ListenableFuture-style rpc calls to service TelemetryService.
   * <pre>
   * ============================================================
   *  Service 4 - Telemetrie medicale &amp; alertes urgence temps reel
   * ============================================================
   * </pre>
   */
  public static final class TelemetryServiceFutureStub
      extends io.grpc.stub.AbstractFutureStub<TelemetryServiceFutureStub> {
    private TelemetryServiceFutureStub(
        io.grpc.Channel channel, io.grpc.CallOptions callOptions) {
      super(channel, callOptions);
    }

    @java.lang.Override
    protected TelemetryServiceFutureStub build(
        io.grpc.Channel channel, io.grpc.CallOptions callOptions) {
      return new TelemetryServiceFutureStub(channel, callOptions);
    }

    /**
     * <pre>
     * Unary : derniere mesure connue d'un patient.
     * </pre>
     */
    public com.google.common.util.concurrent.ListenableFuture<tn.smarthealthcare.telemetry.grpc.VitalSigns> getLastVitals(
        tn.smarthealthcare.telemetry.grpc.PatientRef request) {
      return io.grpc.stub.ClientCalls.futureUnaryCall(
          getChannel().newCall(getGetLastVitalsMethod(), getCallOptions()), request);
    }

    /**
     * <pre>
     * Unary : historique recent des alertes.
     * </pre>
     */
    public com.google.common.util.concurrent.ListenableFuture<tn.smarthealthcare.telemetry.grpc.RecentAlertsResponse> getRecentAlerts(
        tn.smarthealthcare.telemetry.grpc.RecentAlertsRequest request) {
      return io.grpc.stub.ClientCalls.futureUnaryCall(
          getChannel().newCall(getGetRecentAlertsMethod(), getCallOptions()), request);
    }
  }

  private static final int METHODID_SUBSCRIBE_ALERTS = 0;
  private static final int METHODID_GET_LAST_VITALS = 1;
  private static final int METHODID_GET_RECENT_ALERTS = 2;
  private static final int METHODID_STREAM_VITALS = 3;

  private static final class MethodHandlers<Req, Resp> implements
      io.grpc.stub.ServerCalls.UnaryMethod<Req, Resp>,
      io.grpc.stub.ServerCalls.ServerStreamingMethod<Req, Resp>,
      io.grpc.stub.ServerCalls.ClientStreamingMethod<Req, Resp>,
      io.grpc.stub.ServerCalls.BidiStreamingMethod<Req, Resp> {
    private final AsyncService serviceImpl;
    private final int methodId;

    MethodHandlers(AsyncService serviceImpl, int methodId) {
      this.serviceImpl = serviceImpl;
      this.methodId = methodId;
    }

    @java.lang.Override
    @java.lang.SuppressWarnings("unchecked")
    public void invoke(Req request, io.grpc.stub.StreamObserver<Resp> responseObserver) {
      switch (methodId) {
        case METHODID_SUBSCRIBE_ALERTS:
          serviceImpl.subscribeAlerts((tn.smarthealthcare.telemetry.grpc.SubscribeRequest) request,
              (io.grpc.stub.StreamObserver<tn.smarthealthcare.telemetry.grpc.EmergencyAlert>) responseObserver);
          break;
        case METHODID_GET_LAST_VITALS:
          serviceImpl.getLastVitals((tn.smarthealthcare.telemetry.grpc.PatientRef) request,
              (io.grpc.stub.StreamObserver<tn.smarthealthcare.telemetry.grpc.VitalSigns>) responseObserver);
          break;
        case METHODID_GET_RECENT_ALERTS:
          serviceImpl.getRecentAlerts((tn.smarthealthcare.telemetry.grpc.RecentAlertsRequest) request,
              (io.grpc.stub.StreamObserver<tn.smarthealthcare.telemetry.grpc.RecentAlertsResponse>) responseObserver);
          break;
        default:
          throw new AssertionError();
      }
    }

    @java.lang.Override
    @java.lang.SuppressWarnings("unchecked")
    public io.grpc.stub.StreamObserver<Req> invoke(
        io.grpc.stub.StreamObserver<Resp> responseObserver) {
      switch (methodId) {
        case METHODID_STREAM_VITALS:
          return (io.grpc.stub.StreamObserver<Req>) serviceImpl.streamVitals(
              (io.grpc.stub.StreamObserver<tn.smarthealthcare.telemetry.grpc.VitalAck>) responseObserver);
        default:
          throw new AssertionError();
      }
    }
  }

  public static final io.grpc.ServerServiceDefinition bindService(AsyncService service) {
    return io.grpc.ServerServiceDefinition.builder(getServiceDescriptor())
        .addMethod(
          getStreamVitalsMethod(),
          io.grpc.stub.ServerCalls.asyncBidiStreamingCall(
            new MethodHandlers<
              tn.smarthealthcare.telemetry.grpc.VitalSigns,
              tn.smarthealthcare.telemetry.grpc.VitalAck>(
                service, METHODID_STREAM_VITALS)))
        .addMethod(
          getSubscribeAlertsMethod(),
          io.grpc.stub.ServerCalls.asyncServerStreamingCall(
            new MethodHandlers<
              tn.smarthealthcare.telemetry.grpc.SubscribeRequest,
              tn.smarthealthcare.telemetry.grpc.EmergencyAlert>(
                service, METHODID_SUBSCRIBE_ALERTS)))
        .addMethod(
          getGetLastVitalsMethod(),
          io.grpc.stub.ServerCalls.asyncUnaryCall(
            new MethodHandlers<
              tn.smarthealthcare.telemetry.grpc.PatientRef,
              tn.smarthealthcare.telemetry.grpc.VitalSigns>(
                service, METHODID_GET_LAST_VITALS)))
        .addMethod(
          getGetRecentAlertsMethod(),
          io.grpc.stub.ServerCalls.asyncUnaryCall(
            new MethodHandlers<
              tn.smarthealthcare.telemetry.grpc.RecentAlertsRequest,
              tn.smarthealthcare.telemetry.grpc.RecentAlertsResponse>(
                service, METHODID_GET_RECENT_ALERTS)))
        .build();
  }

  private static abstract class TelemetryServiceBaseDescriptorSupplier
      implements io.grpc.protobuf.ProtoFileDescriptorSupplier, io.grpc.protobuf.ProtoServiceDescriptorSupplier {
    TelemetryServiceBaseDescriptorSupplier() {}

    @java.lang.Override
    public com.google.protobuf.Descriptors.FileDescriptor getFileDescriptor() {
      return tn.smarthealthcare.telemetry.grpc.TelemetryProto.getDescriptor();
    }

    @java.lang.Override
    public com.google.protobuf.Descriptors.ServiceDescriptor getServiceDescriptor() {
      return getFileDescriptor().findServiceByName("TelemetryService");
    }
  }

  private static final class TelemetryServiceFileDescriptorSupplier
      extends TelemetryServiceBaseDescriptorSupplier {
    TelemetryServiceFileDescriptorSupplier() {}
  }

  private static final class TelemetryServiceMethodDescriptorSupplier
      extends TelemetryServiceBaseDescriptorSupplier
      implements io.grpc.protobuf.ProtoMethodDescriptorSupplier {
    private final java.lang.String methodName;

    TelemetryServiceMethodDescriptorSupplier(java.lang.String methodName) {
      this.methodName = methodName;
    }

    @java.lang.Override
    public com.google.protobuf.Descriptors.MethodDescriptor getMethodDescriptor() {
      return getServiceDescriptor().findMethodByName(methodName);
    }
  }

  private static volatile io.grpc.ServiceDescriptor serviceDescriptor;

  public static io.grpc.ServiceDescriptor getServiceDescriptor() {
    io.grpc.ServiceDescriptor result = serviceDescriptor;
    if (result == null) {
      synchronized (TelemetryServiceGrpc.class) {
        result = serviceDescriptor;
        if (result == null) {
          serviceDescriptor = result = io.grpc.ServiceDescriptor.newBuilder(SERVICE_NAME)
              .setSchemaDescriptor(new TelemetryServiceFileDescriptorSupplier())
              .addMethod(getStreamVitalsMethod())
              .addMethod(getSubscribeAlertsMethod())
              .addMethod(getGetLastVitalsMethod())
              .addMethod(getGetRecentAlertsMethod())
              .build();
        }
      }
    }
    return result;
  }
}
